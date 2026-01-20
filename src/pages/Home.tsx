import { Link } from "react-router-dom";
import { Search, Zap, Target, Download, Headphones, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const popularModels = [
  { id: "hd600", name: "Sennheiser HD 600", type: "Open-back" },
  { id: "dt770", name: "Beyerdynamic DT 770", type: "Closed-back" },
  { id: "sundara", name: "HiFiMAN Sundara", type: "Planar" },
  { id: "ie300", name: "Sennheiser IE 300", type: "IEM" },
  { id: "blessing2", name: "Moondrop Blessing 2", type: "IEM" },
  { id: "hd560s", name: "Sennheiser HD 560S", type: "Open-back" },
];

const howItWorks = [
  {
    icon: Search,
    title: "Search",
    description: "Find your headphone model in our database",
  },
  {
    icon: Target,
    title: "Pick a goal",
    description: "Choose what you want to improve or match a target",
  },
  {
    icon: Download,
    title: "Export preset",
    description: "Get your EQ preset for any app in one click",
  },
];

export default function Home() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="py-16 md:py-24 px-4">
        <div className="container-tight text-center">
          <h1 className="font-display text-3xl md:text-5xl font-bold mb-6 leading-tight">
            Find your headphone.{" "}
            <span className="text-gradient">See the curve.</span>
            <br />
            Generate EQ in one click.
          </h1>
          
          {/* Big Search Bar */}
          <div className="relative max-w-xl mx-auto mt-10 mb-12">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input 
              placeholder="Search for a headphone model..." 
              className="pl-12 pr-4 py-6 text-lg bg-card border-border rounded-xl shadow-lg"
              disabled
            />
          </div>

          {/* Mode Selection Cards */}
          <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <Link to="/model/demo?mode=simple">
              <Card className="glass-card hover:border-primary/50 transition-all cursor-pointer group h-full">
                <CardHeader className="pb-3">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/20 transition-colors">
                    <Sparkles className="w-6 h-6 text-primary" />
                  </div>
                  <CardTitle className="text-xl">Simple Mode</CardTitle>
                  <CardDescription>Recommended for most users</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Pick a goal, generate EQ, and export. No technical knowledge required.
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/model/demo?mode=pro">
              <Card className="glass-card hover:border-primary/50 transition-all cursor-pointer group h-full">
                <CardHeader className="pb-3">
                  <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center mb-3 group-hover:bg-secondary/80 transition-colors">
                    <Zap className="w-6 h-6 text-foreground" />
                  </div>
                  <CardTitle className="text-xl">Pro Mode</CardTitle>
                  <CardDescription>For advanced users</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Full control over targets, smoothing, band count, and more.
                  </p>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-16 bg-card/30">
        <div className="container-wide">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-center mb-12">
            How it works
          </h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {howItWorks.map((step, index) => (
              <div key={step.title} className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 relative">
                  <step.icon className="w-7 h-7 text-primary" />
                  <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{step.title}</h3>
                <p className="text-muted-foreground text-sm">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Models */}
      <section className="py-16">
        <div className="container-wide">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-center mb-12">
            Popular models
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {popularModels.map((model) => (
              <Link key={model.id} to={`/model/${model.id}`}>
                <Card className="glass-card hover:border-primary/50 transition-all cursor-pointer">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                      <Headphones className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{model.name}</p>
                      <p className="text-xs text-muted-foreground">{model.type}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border">
        <div className="container-wide text-center">
          <p className="text-sm text-muted-foreground">
            TuneLink is not affiliated with any headphone manufacturer. Frequency response data is sourced from community measurements.
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            © 2025 TuneLink. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
