import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SquiglinkPhone {
  name: string;
  file: string | string[];
  suffix?: string | string[];
  reviewScore?: string;
  reviewLink?: string;
  price?: string;
  shopLink?: string;
  preferredShop?: string;
}

interface SquiglinkBrand {
  name: string;
  phones: SquiglinkPhone[];
}

interface NormalizedModel {
  brand_name: string;
  model_name: string;
  full_name: string;
  type: string;
  file_refs: string[];
  suffix_labels: string[];
  price: string | null;
  shop_link: string | null;
  review_score: string | null;
  review_link: string | null;
  preferred_shop: string | null;
  source: string;
}

interface SyncStats {
  brandsProcessed: number;
  phonesProcessed: number;
  modelsInserted: number;
  failures: Array<{ brand: string; model: string; reason: string }>;
  dataSource: string;
}

// Infer type from brand name or model name
function inferType(brandName: string, modelName: string): string {
  const fullName = `${brandName} ${modelName}`.toLowerCase();
  
  // Common headphone type indicators
  if (fullName.includes("iem") || fullName.includes("in-ear")) return "iem";
  if (fullName.includes("earbud")) return "earbud";
  if (fullName.includes("headphone") || fullName.includes("over-ear")) return "headphone";
  if (fullName.includes("on-ear")) return "on-ear";
  if (fullName.includes("tws") || fullName.includes("wireless")) return "tws";
  
  // Known headphone brands
  const headphoneBrands = [
    "sennheiser", "beyerdynamic", "audio-technica", "akg", "hifiman", "audeze",
    "focal", "grado", "sony", "bose", "meze", "zmf", "dan clark", "stax",
    "philips", "aiaiai", "v-moda", "jvc", "koss", "fostex", "denon"
  ];
  
  const brandLower = brandName.toLowerCase();
  if (headphoneBrands.some(b => brandLower.includes(b))) return "headphone";
  
  // Known IEM brands (most Squiglink entries are IEMs)
  const iemBrands = [
    "7hz", "moondrop", "truthear", "kz", "cca", "tin hifi", "fiio", "dunu", 
    "ikko", "thieaudio", "see audio", "kiwi ears", "tangzu", "yanyin", "simgot",
    "letshuoer", "shuoer", "hidizs", "kinera", "blon", "tripowin", "tanchjim",
    "softears", "kefine", "nicehck", "tipsy", "juzear", "qkz", "trn", "ccz",
    "64 audio", "campfire", "empire ears", "vision ears", "noble", "unique melody",
    "fearless", "final audio", "etymotic", "westone", "shure", "sennheiser ie",
    "sony ier", "jh audio", "custom art"
  ];
  
  if (iemBrands.some(b => brandLower.includes(b) || fullName.includes(b))) return "iem";
  
  return "iem"; // Default to IEM since Squiglink is primarily IEM-focused
}

// Parse and validate price
function parsePrice(rawPrice: string | undefined | null): string | null {
  if (!rawPrice || typeof rawPrice !== 'string') {
    return null;
  }
  
  const trimmed = rawPrice.trim();
  
  // Check for invalid/placeholder values
  if (trimmed === "" || trimmed === "?" || trimmed === "??" || trimmed === "???") {
    return null;
  }
  
  // Check for non-price text
  const invalidPatterns = ["priceless", "n/a", "na", "tba", "tbd", "discontinued", "unknown"];
  if (invalidPatterns.some(p => trimmed.toLowerCase() === p)) {
    return null;
  }
  
  // Valid price - store as-is
  return trimmed;
}

function normalizePhone(brand: SquiglinkBrand, phone: SquiglinkPhone, stats: SyncStats): NormalizedModel | null {
  try {
    // Normalize file refs to always be an array
    let fileRefs: string[];
    if (Array.isArray(phone.file)) {
      fileRefs = phone.file.filter(f => f && typeof f === 'string');
    } else if (phone.file && typeof phone.file === 'string') {
      fileRefs = [phone.file];
    } else {
      stats.failures.push({
        brand: brand.name,
        model: phone.name,
        reason: "Missing or invalid file reference"
      });
      return null;
    }

    if (fileRefs.length === 0) {
      stats.failures.push({
        brand: brand.name,
        model: phone.name,
        reason: "Empty file refs after filtering"
      });
      return null;
    }
    
    // Normalize suffix labels to always be an array matching fileRefs length
    let suffixLabels: string[];
    if (phone.suffix) {
      if (Array.isArray(phone.suffix)) {
        suffixLabels = phone.suffix.map(s => s || "");
      } else if (typeof phone.suffix === 'string') {
        suffixLabels = [phone.suffix];
      } else {
        suffixLabels = new Array(fileRefs.length).fill("");
      }
    } else {
      suffixLabels = new Array(fileRefs.length).fill("");
    }
    
    // Pad suffix labels to match file refs length if needed
    while (suffixLabels.length < fileRefs.length) {
      suffixLabels.push("");
    }
    
    const fullName = `${brand.name} ${phone.name}`.trim();
    
    // Parse price properly
    const price = parsePrice(phone.price);
    
    return {
      brand_name: brand.name,
      model_name: phone.name,
      full_name: fullName,
      type: inferType(brand.name, phone.name),
      file_refs: fileRefs,
      suffix_labels: suffixLabels,
      price: price,
      shop_link: phone.shopLink || null,
      review_score: phone.reviewScore || null,
      review_link: phone.reviewLink || null,
      preferred_shop: phone.preferredShop || null,
      source: "squiglink",
    };
  } catch (error) {
    stats.failures.push({
      brand: brand.name,
      model: phone.name,
      reason: error instanceof Error ? error.message : "Unknown error"
    });
    return null;
  }
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // Verify admin authentication
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    console.log("Missing authorization header");
    return new Response(
      JSON.stringify({ error: 'Unauthorized - missing authorization header' }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Create client with user's auth token to verify their identity
  const userSupabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } }
  });

  // Verify the JWT and get claims
  const token = authHeader.replace('Bearer ', '');
  const { data: claimsData, error: claimsError } = await userSupabase.auth.getClaims(token);
  
  if (claimsError || !claimsData?.claims) {
    console.log("Invalid token:", claimsError?.message);
    return new Response(
      JSON.stringify({ error: 'Unauthorized - invalid token' }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const userId = claimsData.claims.sub;
  if (!userId) {
    console.log("No user ID in claims");
    return new Response(
      JSON.stringify({ error: 'Unauthorized - no user ID' }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Check if user is admin using service role client
  const serviceSupabase = createClient(supabaseUrl, supabaseServiceKey);
  
  const { data: roleData, error: roleError } = await serviceSupabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .eq('role', 'admin')
    .maybeSingle();

  if (roleError) {
    console.log("Error checking role:", roleError.message);
    return new Response(
      JSON.stringify({ error: 'Failed to verify admin status' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  if (!roleData) {
    console.log("User is not admin:", userId);
    return new Response(
      JSON.stringify({ error: 'Forbidden - admin access required' }),
      { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  console.log("Admin access verified for user:", userId);

  // Parse request body to check for useRemote option
  let useRemote = false;
  try {
    if (req.method === "POST") {
      const body = await req.json();
      useRemote = body?.useRemote === true;
    }
  } catch {
    // No body or invalid JSON, use default (local)
  }

  const stats: SyncStats = {
    brandsProcessed: 0,
    phonesProcessed: 0,
    modelsInserted: 0,
    failures: [],
    dataSource: useRemote ? "remote" : "local",
  };

  try {
    const supabase = serviceSupabase;

    console.log(`Starting Squiglink sync (source: ${stats.dataSource})...`);

    // Update status to syncing
    await supabase
      .from("index_metadata")
      .update({ 
        sync_status: "syncing", 
        sync_error: null,
        updated_at: new Date().toISOString() 
      })
      .eq("id", "squiglink");

    // Fetch the phone book - LOCAL by default, REMOTE if requested
    let data: SquiglinkBrand[];
    
    if (useRemote) {
      console.log("Fetching phone_book.json from REMOTE (squig.link)...");
      const response = await fetch("https://squig.link/data/phone_book.json");
      
      if (!response.ok) {
        throw new Error(`Failed to fetch remote data: ${response.status}`);
      }
      
      data = await response.json();
    } else {
      // Use local bundled file - fetch from the app's public directory
      // In edge function context, we need to use the project URL
      const projectUrl = supabaseUrl.replace('.supabase.co', '.lovable.app').replace('https://ctbbnfyzbyefhsesyunx', 'https://id-preview--642e143c-71fb-437c-9897-72122a198898');
      const localUrl = `${projectUrl}/data/phone_book.json`;
      
      console.log(`Fetching phone_book.json from LOCAL: ${localUrl}`);
      
      try {
        const response = await fetch(localUrl);
        
        if (!response.ok) {
          console.log(`Local fetch failed (${response.status}), trying alternative path...`);
          // Try direct project URL if preview fails
          const altResponse = await fetch("https://squig.link/data/phone_book.json");
          if (!altResponse.ok) {
            throw new Error(`Failed to fetch data: ${altResponse.status}`);
          }
          data = await altResponse.json();
          stats.dataSource = "remote-fallback";
        } else {
          data = await response.json();
        }
      } catch (fetchError) {
        console.log("Local fetch error, falling back to remote...");
        const response = await fetch("https://squig.link/data/phone_book.json");
        if (!response.ok) {
          throw new Error(`Failed to fetch fallback data: ${response.status}`);
        }
        data = await response.json();
        stats.dataSource = "remote-fallback";
      }
    }
    
    stats.brandsProcessed = data.length;
    console.log(`Fetched ${data.length} brands from ${stats.dataSource}`);

    // Normalize all phones
    const normalizedModels: NormalizedModel[] = [];
    
    for (const brand of data) {
      if (!brand.phones || !Array.isArray(brand.phones)) {
        console.warn(`Brand "${brand.name}" has no phones array, skipping`);
        continue;
      }
      
      for (const phone of brand.phones) {
        stats.phonesProcessed++;
        const normalized = normalizePhone(brand, phone, stats);
        if (normalized) {
          normalizedModels.push(normalized);
        }
      }
    }

    console.log(`Normalized ${normalizedModels.length} models from ${stats.phonesProcessed} phones`);
    console.log(`Failures: ${stats.failures.length}`);

    // Count models with valid prices
    const modelsWithPrice = normalizedModels.filter(m => m.price !== null).length;
    console.log(`Models with valid price: ${modelsWithPrice}`);

    // Clear existing data and insert new
    console.log("Clearing existing headphone_models...");
    const { error: deleteError } = await supabase
      .from("headphone_models")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");

    if (deleteError) {
      console.error("Delete error:", deleteError);
      throw deleteError;
    }

    // Insert in batches of 100 (smaller batches for reliability)
    const batchSize = 100;
    let inserted = 0;
    
    for (let i = 0; i < normalizedModels.length; i += batchSize) {
      const batch = normalizedModels.slice(i, i + batchSize);
      const { error } = await supabase.from("headphone_models").insert(batch);
      
      if (error) {
        console.error(`Batch insert error at ${i}:`, error);
        // Continue with remaining batches instead of failing completely
        stats.failures.push({
          brand: "BATCH",
          model: `batch-${i}`,
          reason: error.message
        });
        continue;
      }
      
      inserted += batch.length;
      console.log(`Inserted ${inserted}/${normalizedModels.length} models`);
    }

    stats.modelsInserted = inserted;

    // Update metadata with success
    await supabase
      .from("index_metadata")
      .update({
        last_synced_at: new Date().toISOString(),
        model_count: inserted,
        sync_status: "idle",
        sync_error: stats.failures.length > 0 ? `${stats.failures.length} failures` : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", "squiglink");

    console.log("Squiglink sync completed successfully");

    return new Response(
      JSON.stringify({
        success: true,
        message: `Synced ${inserted} models from ${data.length} brands`,
        stats: {
          brandsProcessed: stats.brandsProcessed,
          phonesProcessed: stats.phonesProcessed,
          modelsInserted: stats.modelsInserted,
          modelsWithPrice,
          failureCount: stats.failures.length,
          failures: stats.failures.slice(0, 50), // Limit failures in response
          dataSource: stats.dataSource,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Squiglink sync error:", errorMessage);

    // Try to update error status
    try {
      await serviceSupabase
        .from("index_metadata")
        .update({
          sync_status: "error",
          sync_error: errorMessage,
          updated_at: new Date().toISOString(),
        })
        .eq("id", "squiglink");
    } catch (e) {
      console.error("Failed to update error status:", e);
    }

    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage,
        stats,
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
