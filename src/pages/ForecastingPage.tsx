import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { useMemo, useState } from "react";
import { getMonth, getYear, format, getDaysInMonth, startOfMonth, addDays } from "date-fns";
import { fr } from 'date-fns/locale';
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { Goal } from "@shared/types";
import { cn } from "@/lib/utils";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
export default function ForecastingPage() {
  const goals = useStore((state) => state.goals);
  const sales = useStore((state) => state.sales);
  const upsertGoal = useStore((state) => state.upsertGoal);
  const [isGoalDialogOpen, setIsGoalDialogOpen] = useState(false);
  const [newGoal, setNewGoal] = useState({ salesTarget: 0, revenueTarget: 0 });
  const { currentMonthGoal, salesProgress, revenueProgress, currentSales, currentRevenue, performanceData } = useMemo(() => {
    const now = new Date();
    const currentMonth = getMonth(now) + 1;
    const currentYear = getYear(now);
    const goal = goals.find(g => g.month === currentMonth && g.year === currentYear) || {
      salesTarget: 250,
      revenueTarget: 7500,
    };
    const currentMonthSales = sales.filter(s => {
      const saleDate = new Date(s.saleDate);
      return getMonth(saleDate) + 1 === currentMonth && getYear(saleDate) === currentYear;
    });
    const currentSales = currentMonthSales.reduce((acc, s) => acc + s.quantity, 0);
    const currentRevenue = currentMonthSales.reduce((acc, s) => acc + s.totalPrice, 0);
    const salesProgress = goal.salesTarget > 0 ? (currentSales / goal.salesTarget) * 100 : 0;
    const revenueProgress = goal.revenueTarget > 0 ? (currentRevenue / goal.revenueTarget) * 100 : 0;
    // Performance Chart Data
    const daysInMonth = getDaysInMonth(now);
    const monthStart = startOfMonth(now);
    let cumulativeRevenue = 0;
    const dailyRevenue = new Map<number, number>();
    currentMonthSales.forEach(sale => {
      const day = new Date(sale.saleDate).getDate();
      dailyRevenue.set(day, (dailyRevenue.get(day) || 0) + sale.totalPrice);
    });
    const performanceData = Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      const date = addDays(monthStart, i);
      cumulativeRevenue += dailyRevenue.get(day) || 0;
      const projectedRevenue = (goal.revenueTarget / daysInMonth) * day;
      return {
        name: format(date, 'd MMM', { locale: fr }),
        'Revenu Réel': cumulativeRevenue,
        'Objectif Projeté': projectedRevenue,
      };
    });
    return {
      currentMonthGoal: goal,
      salesProgress,
      revenueProgress,
      currentSales,
      currentRevenue,
      performanceData
    };
  }, [goals, sales]);
  const handleSetGoal = async () => {
    const now = new Date();
    const goalData = {
      month: getMonth(now) + 1,
      year: getYear(now),
      salesTarget: newGoal.salesTarget,
      revenueTarget: newGoal.revenueTarget,
    };
    try {
      const savedGoal = await api<Goal>('/api/goals', {
        method: 'POST',
        body: JSON.stringify(goalData),
      });
      upsertGoal(savedGoal);
      toast.success("L'objectif mensuel a été défini avec succès !");
      setIsGoalDialogOpen(false);
    } catch (error) {
      toast.error("Échec de la définition du nouvel objectif.");
      console.error(error);
    }
  };
  const getProgressColorClass = (progress: number) => {
    if (progress >= 100) return "bg-green-500";
    if (progress >= 80) return "bg-yellow-500";
    return "bg-red-500";
  };
  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold tracking-tight">Prévisions</h1>
        <Dialog open={isGoalDialogOpen} onOpenChange={setIsGoalDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setNewGoal({ salesTarget: currentMonthGoal.salesTarget, revenueTarget: currentMonthGoal.revenueTarget })}>
              <PlusCircle className="mr-2 h-4 w-4" /> Définir un objectif
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Définir l'objectif pour {format(new Date(), 'MMMM yyyy', { locale: fr })}</DialogTitle>
              <DialogDescription>
                Définissez vos objectifs de ventes et de revenus pour le mois en cours.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="salesTarget" className="text-right">Objectif de ventes</Label>
                <Input id="salesTarget" type="number" value={newGoal.salesTarget} onChange={(e) => setNewGoal({ ...newGoal, salesTarget: parseInt(e.target.value) || 0 })} className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="revenueTarget" className="text-right">Objectif de revenus</Label>
                <Input id="revenueTarget" type="number" value={newGoal.revenueTarget} onChange={(e) => setNewGoal({ ...newGoal, revenueTarget: parseFloat(e.target.value) || 0 })} className="col-span-3" />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleSetGoal}>Enregistrer l'objectif</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Objectif de ce mois-ci</CardTitle>
          <CardDescription>Suivi de la progression par rapport à vos objectifs mensuels de ventes et de revenus.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-base font-medium">Objectif de ventes</span>
              <span className="text-sm font-medium">{currentSales} / {currentMonthGoal.salesTarget} unités</span>
            </div>
            <Progress value={salesProgress} className={cn("h-4", `[&>div]:${getProgressColorClass(salesProgress)}`)} />
            <p className="text-right text-sm text-muted-foreground mt-1">{salesProgress.toFixed(1)}% de l'objectif atteint</p>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-base font-medium">Objectif de revenus</span>
              <span className="text-sm font-medium">{currentRevenue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })} / {currentMonthGoal.revenueTarget.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</span>
            </div>
            <Progress value={revenueProgress} className={cn("h-4", `[&>div]:${getProgressColorClass(revenueProgress)}`)} />
            <p className="text-right text-sm text-muted-foreground mt-1">{revenueProgress.toFixed(1)}% de l'objectif atteint</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Analyse des performances</CardTitle>
          <CardDescription>Progression du revenu cumulé par rapport à l'objectif projeté pour le mois en cours.</CardDescription>
        </CardHeader>
        <CardContent className="pl-2">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={performanceData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${Number(value) / 1000}k €`} />
              <Tooltip
                formatter={(value: number) => value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                contentStyle={{
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 'var(--radius)',
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="Revenu Réel" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Objectif Projeté" stroke="hsl(var(--chart-2))" strokeWidth={2} strokeDasharray="5 5" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}