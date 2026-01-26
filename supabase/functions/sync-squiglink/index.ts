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
    
    return {
      brand_name: brand.name,
      model_name: phone.name,
      full_name: fullName,
      type: inferType(brand.name, phone.name),
      file_refs: fileRefs,
      suffix_labels: suffixLabels,
      price: phone.price || null,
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

  const stats: SyncStats = {
    brandsProcessed: 0,
    phonesProcessed: 0,
    modelsInserted: 0,
    failures: [],
  };

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Starting Squiglink sync...");

    // Update status to syncing
    await supabase
      .from("index_metadata")
      .update({ 
        sync_status: "syncing", 
        sync_error: null,
        updated_at: new Date().toISOString() 
      })
      .eq("id", "squiglink");

    // Fetch the phone book from Squiglink
    console.log("Fetching phone_book.json from Squiglink...");
    const response = await fetch("https://squig.link/data/phone_book.json");
    
    if (!response.ok) {
      throw new Error(`Failed to fetch Squiglink data: ${response.status}`);
    }

    const data: SquiglinkBrand[] = await response.json();
    stats.brandsProcessed = data.length;
    console.log(`Fetched ${data.length} brands from Squiglink`);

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
          failureCount: stats.failures.length,
          failures: stats.failures.slice(0, 50), // Limit failures in response
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Squiglink sync error:", errorMessage);

    // Try to update error status
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseServiceKey);
      
      await supabase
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
