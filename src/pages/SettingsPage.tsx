import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStore } from "@/lib/store";
import { Settings } from "@shared/types";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
export default function SettingsPage() {
  const settings = useStore((state) => state.settings);
  const updateSettings = useStore((state) => state.updateSettings);
  const [feePercentage, setFeePercentage] = useState(15);
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => {
    if (settings) {
      setFeePercentage(settings.netMarginFeePercentage);
    }
  }, [settings]);
  const handleSaveSettings = async () => {
    setIsLoading(true);
    try {
      const updatedSettings = await api<Settings>('/api/settings', {
        method: 'POST',
        body: JSON.stringify({ netMarginFeePercentage: feePercentage }),
      });
      updateSettings(updatedSettings);
      toast.success("Paramètres enregistrés avec succès !");
    } catch (error) {
      toast.error("Échec de l'enregistrement des paramètres.");
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <div className="space-y-8 animate-fade-in">
      <h1 className="text-4xl font-bold tracking-tight">Paramètres</h1>
      <Card>
        <CardHeader>
          <CardTitle>Calculs financiers</CardTitle>
          <CardDescription>
            Configurez les paramètres utilisés pour les calculs financiers dans l'application.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-md space-y-2">
            <Label htmlFor="feePercentage">Pourcentage des frais de marge nette</Label>
            <div className="flex items-center gap-2">
              <Input
                id="feePercentage"
                type="number"
                value={feePercentage}
                onChange={(e) => setFeePercentage(parseFloat(e.target.value) || 0)}
                className="w-32"
                min="0"
                max="100"
              />
              <span className="text-muted-foreground">%</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Ce pourcentage (par ex. 15 pour 15%) est déduit de la marge brute pour estimer la marge nette.
            </p>
          </div>
          <Button onClick={handleSaveSettings} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Enregistrer les modifications
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}