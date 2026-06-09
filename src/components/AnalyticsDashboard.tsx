import React, { useMemo } from 'react';
import { BillingEntry } from '../types';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { Calculator, Calendar, Landmark, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';

interface AnalyticsDashboardProps {
  entries: BillingEntry[];
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ entries }) => {
  
  // 1. Calculate KPI totals
  const totalAmount = useMemo(() => {
    return entries.reduce((acc, current) => acc + current.amount, 0);
  }, [entries]);

  const entryCount = entries.length;

  const averageDailyAmount = useMemo(() => {
    if (entryCount === 0) return 0;
    // Get unique dates
    const uniqueDates = new Set(entries.map(e => e.date));
    return totalAmount / Math.max(1, uniqueDates.size);
  }, [entries, totalAmount, entryCount]);

  const topPlate = useMemo(() => {
    if (entryCount === 0) return { plate: 'Nenhuma', amount: 0 };
    const plateMap: Record<string, number> = {};
    entries.forEach(e => {
      plateMap[e.plate] = (plateMap[e.plate] || 0) + e.amount;
    });

    let bestPlate = '';
    let maxVal = 0;
    Object.entries(plateMap).forEach(([plate, val]) => {
      if (val > maxVal) {
        maxVal = val;
        bestPlate = plate;
      }
    });

    return { plate: bestPlate, amount: maxVal };
  }, [entries, entryCount]);

  // 2. Format Currency standard BRL (R$) helper
  const formatBRL = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(val);
  };

  // 3. Prepare data for: Faturamento por Placa
  const dataByPlate = useMemo(() => {
    const plateMap: Record<string, number> = {};
    entries.forEach(e => {
      plateMap[e.plate] = (plateMap[e.plate] || 0) + e.amount;
    });
    
    return Object.entries(plateMap)
      .map(([plate, amount]) => ({ plate, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [entries]);

  // 4. Prepare data for: Faturamento por Timeline (Daily total)
  const dataByTimeline = useMemo(() => {
    const dateMap: Record<string, number> = {};
    entries.forEach(e => {
      dateMap[e.date] = (dateMap[e.date] || 0) + e.amount;
    });

    return Object.entries(dateMap)
      .map(([date, amount]) => {
        // format date slightly better
        const [, m, d] = date.split('-');
        return {
          originalDate: date,
          dateLabel: `${d}/${m}`,
          amount
        };
      })
      .sort((a, b) => a.originalDate.localeCompare(b.originalDate));
  }, [entries]);

  // High-contrast color palette matching emerald tailwind
  const EMERALD_COLORS = ['#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'];

  // Custom Tooltip for charts
  const CustomTooltip = ({ active, payload, label, title }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 p-3 rounded-xl shadow-lg font-sans text-xs">
          <p className="font-medium text-neutral-400 dark:text-neutral-500 mb-1">{label || title || ''}</p>
          <p className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">
            {formatBRL(payload[0].value)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Faturado */}
        <motion.div 
          whileHover={{ y: -3 }}
          className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-neutral-100 dark:border-neutral-800 shadow-xs flex items-center gap-4 transition-all"
        >
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl text-emerald-600 dark:text-emerald-400">
            <Landmark className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 font-sans tracking-wide uppercase">Faturamento Total</p>
            <h4 className="text-xl font-display font-bold text-neutral-800 dark:text-neutral-50 mt-1">
              {formatBRL(totalAmount)}
            </h4>
            <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">Soma do período selecionado</p>
          </div>
        </motion.div>

        {/* Lançamentos */}
        <motion.div 
          whileHover={{ y: -3 }}
          className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-neutral-100 dark:border-neutral-800 shadow-xs flex items-center gap-4 transition-all"
        >
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 rounded-xl text-indigo-600 dark:text-indigo-400">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 font-sans tracking-wide uppercase">Lançamentos</p>
            <h4 className="text-xl font-display font-bold text-neutral-800 dark:text-neutral-50 mt-1">
              {entryCount} {entryCount === 1 ? 'registro' : 'registros'}
            </h4>
            <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">Dias com faturamento logado</p>
          </div>
        </motion.div>

        {/* Faturamento Médio */}
        <motion.div 
          whileHover={{ y: -3 }}
          className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-neutral-100 dark:border-neutral-800 shadow-xs flex items-center gap-4 transition-all"
        >
          <div className="p-3 bg-sky-50 dark:bg-sky-950/20 rounded-xl text-sky-600 dark:text-sky-400">
            <Calculator className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 font-sans tracking-wide uppercase">Média Diária</p>
            <h4 className="text-xl font-display font-bold text-neutral-800 dark:text-neutral-50 mt-1">
              {formatBRL(averageDailyAmount)}
            </h4>
            <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">Ticket médio por dia ativo</p>
          </div>
        </motion.div>

        {/* Placa Líder */}
        <motion.div 
          whileHover={{ y: -3 }}
          className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-neutral-100 dark:border-neutral-800 shadow-xs flex items-center gap-4 transition-all"
        >
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl text-amber-600 dark:text-amber-400">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 font-sans tracking-wide uppercase">Placa Rentável</p>
            <h4 className="text-xl mt-1 flex items-center gap-1.5 leading-none">
              <span className="font-mono font-bold text-neutral-850 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/50 px-2 py-0.5 rounded-sm border border-amber-200 dark:border-amber-800 text-base">{topPlate.plate}</span>
            </h4>
            <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-1">
              {formatBRL(topPlate.amount)} faturados
            </p>
          </div>
        </motion.div>

      </div>

      {/* Recharts visualizations */}
      {entryCount > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Chart 1: Timeline History */}
          <div className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-neutral-100 dark:border-neutral-800 shadow-xs">
            <div className="mb-4">
              <h4 className="text-sm font-display font-semibold text-neutral-800 dark:text-neutral-100">Evolução do Faturamento no Tempo</h4>
              <p className="text-xs text-neutral-400 dark:text-neutral-450 mt-0.5">Faturamento acumulado somado por dia</p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dataByTimeline} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" className="stroke-neutral-200 dark:stroke-neutral-800" />
                  <XAxis 
                    dataKey="dateLabel" 
                    stroke="#a3a3a3" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                  />
                  <YAxis 
                    stroke="#a3a3a3" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `R$ ${value}`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line 
                    type="monotone" 
                    dataKey="amount" 
                    stroke="#10b981" 
                    strokeWidth={3} 
                    dot={{ r: 4, stroke: '#10b981', strokeWidth: 2, fill: '#ffffff' }}
                    activeDot={{ r: 6, fill: '#10b981' }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Comparing Plates */}
          <div className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-neutral-100 dark:border-neutral-800 shadow-xs">
            <div className="mb-4">
              <h4 className="text-sm font-display font-semibold text-neutral-800 dark:text-neutral-100">Faturamento por Placa</h4>
              <p className="text-xs text-neutral-400 dark:text-neutral-450 mt-0.5">Comparativo do faturamento consolidado de cada veículo</p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataByPlate.slice(0, 8)} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" className="stroke-neutral-200 dark:stroke-neutral-800" />
                  <XAxis 
                    dataKey="plate" 
                    stroke="#a3a3a3" 
                    fontSize={11} 
                    fontWeight="bold"
                    tickLine={false} 
                    axisLine={false} 
                  />
                  <YAxis 
                    stroke="#a3a3a3" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `R$ ${value}`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="amount" fill="#10b981" radius={[4, 4, 0, 0]}>
                    {dataByPlate.slice(0, 8).map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={EMERALD_COLORS[index % EMERALD_COLORS.length]} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      ) : (
        <div className="bg-neutral-55 dark:bg-neutral-950/25 px-6 py-12 text-center rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800">
          <p className="text-sm text-neutral-500 dark:text-neutral-400 font-sans">Nenhum faturamento registrado no período selecionado.</p>
        </div>
      )}
    </div>
  );
};
