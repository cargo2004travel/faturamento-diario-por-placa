import React, { useState, useMemo } from 'react';
import { FirebaseProvider, useFirebase } from './context/FirebaseContext';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { BillingTable } from './components/BillingTable';
import { BillingForm } from './components/BillingForm';
import { BillingEntry, getCustomPlates, saveCustomPlate } from './types';
import { exportToPDF, exportToExcel } from './utils/exporters';
import { 
  Plus, 
  Calendar, 
  LogOut, 
  Lock, 
  Unlock, 
  Sparkles, 
  Coins, 
  Menu, 
  TrendingUp, 
  HelpCircle,
  Clock,
  User as UserIcon,
  Sun,
  Moon,
  FileSpreadsheet,
  FileDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function DashboardContent() {
  const { 
    user, 
    loading, 
    entries, 
    isDemoMode, 
    loginWithGoogle, 
    logout, 
    deleteEntry 
  } = useFirebase();

  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingEntry, setEditingEntry] = useState<BillingEntry | null>(null);
  const [selectedPlateFilter, setSelectedPlateFilter] = useState<string>('all');
  
  // Date range filters
  const [datePreset, setDatePreset] = useState<string>('this-month');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  
  // Menu visibility toggling
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [isAddPlateOpen, setIsAddPlateOpen] = useState<boolean>(false);
  const [newPlateInput, setNewPlateInput] = useState<string>('');
  const [plateError, setPlateError] = useState<string>('');

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('faturamento_theme');
    return saved === 'dark';
  });

  // Keep dark class on page synced
  React.useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('faturamento_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('faturamento_theme', 'light');
    }
  }, [darkMode]);

  // Force visual update on table/form on adding custom plate
  const [platesUpdateNonce, setPlatesUpdateNonce] = useState<number>(0);

  // Initialize dates once
  React.useEffect(() => {
    applyDatePreset('this-month');
  }, []);

  // Set date ranges helper
  const applyDatePreset = (preset: string) => {
    setDatePreset(preset);
    const today = new Date();
    
    // helper to get YYYY-MM-DD
    const formatDate = (d: Date) => {
      const offset = d.getTimezoneOffset();
      const localD = new Date(d.getTime() - (offset * 60 * 1000));
      return localD.toISOString().split('T')[0];
    };

    if (preset === '7-days') {
      const past = new Date();
      past.setDate(today.getDate() - 7);
      setStartDate(formatDate(past));
      setEndDate(formatDate(today));
    } else if (preset === 'this-month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      setStartDate(formatDate(firstDay));
      setEndDate(formatDate(lastDay));
    } else if (preset === 'last-month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastDay = new Date(today.getFullYear(), today.getMonth(), 0);
      setStartDate(formatDate(firstDay));
      setEndDate(formatDate(lastDay));
    } else if (preset === 'all-time') {
      setStartDate('');
      setEndDate('');
    }
  };

  // Filter entries strictly by period (startDate / endDate range)
  const filteredEntriesByPeriod = useMemo(() => {
    return entries.filter(e => {
      if (startDate && e.date < startDate) return false;
      if (endDate && e.date > endDate) return false;
      return true;
    });
  }, [entries, startDate, endDate]);

  const handleOpenNewForm = () => {
    setEditingEntry(null);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (entry: BillingEntry) => {
    setEditingEntry(entry);
    setIsFormOpen(true);
  };

  return (
    <div className="min-h-screen bg-neutral-50/50 dark:bg-neutral-950 flex flex-col font-sans text-neutral-800 dark:text-neutral-200 transition-colors duration-200">
      
      {/* Top Banner Navigation Bar */}
      <header className="bg-white dark:bg-neutral-900 border-b border-neutral-100 dark:border-neutral-800 px-6 py-4 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Brand Logo Header */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600 border border-emerald-700 text-white rounded-xl shadow-xs">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-display font-bold text-neutral-800 dark:text-neutral-50 tracking-tight flex items-center gap-2">
                Faturamento Diário
                <span className="text-xs font-sans font-medium bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 px-2 py-0.5 rounded-full">
                  Placas
                </span>
              </h1>
              <p className="text-xs text-neutral-400 dark:text-neutral-400 font-sans mt-0.5">Painel de Consolidação e Inteligência Financeira</p>
            </div>
          </div>

          {/* Database Synchronization status block + Auth */}
          <div className="flex items-center gap-3.5 flex-wrap justify-center">
            
            {/* Sync status indicator */}
            {!loading && (
              <div className={`px-3 py-1 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${
                isDemoMode 
                  ? 'bg-amber-50 border-amber-200 text-amber-800' 
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}>
                {isDemoMode ? (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-amber-600" />
                    <span>Modo de Demonstração (Local)</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                    <span>Nuvem Ativa (Firestore)</span>
                  </>
                )}
              </div>
            )}

            {/* Auth panel */}
            {loading ? (
              <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
            ) : user ? (
              <div className="flex items-center gap-3 bg-neutral-100/50 hover:bg-neutral-100 border border-neutral-200 rounded-xl p-1.5 pr-3.5 transition-all">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'Avatar'} className="w-7 h-7 rounded-lg object-cover border border-neutral-300" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-7 h-7 bg-emerald-600 text-white rounded-lg flex items-center justify-center font-bold text-xs">
                    {user.email?.[0].toUpperCase()}
                  </div>
                )}
                <div className="text-left hidden md:block">
                  <p className="text-xs font-bold text-neutral-700 leading-none truncate max-w-[130px]">{user.displayName || user.email}</p>
                  <p className="text-[10px] text-neutral-400 font-sans mt-0.5">Acesso Seguro</p>
                </div>
                <button 
                  onClick={logout}
                  className="p-1 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-all cursor-pointer"
                  title="Sair do Sistema"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={loginWithGoogle}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 border border-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5" />
                Entrar com Google
              </button>
            )}

            {/* Dark/Light mode button */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="px-3.5 py-2 border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 bg-white dark:bg-neutral-900 rounded-xl transition-all cursor-pointer flex items-center gap-2 text-xs font-semibold select-none"
              title={darkMode ? "Mudar para Claro" : "Mudar para Escuro"}
            >
              {darkMode ? (
                <>
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span>Modo Claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-indigo-500" />
                  <span>Modo Escuro</span>
                </>
              )}
            </button>

            {/* Help Button */}
            <button
              onClick={() => setIsHelpOpen(true)}
              className="p-2 border border-neutral-200 dark:border-neutral-700 text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 bg-white dark:bg-neutral-900 rounded-xl transition-all cursor-pointer flex items-center"
              title="Ajuda / Informações"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Main Core Dashboard Content Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Call to action for offline users */}
        {isDemoMode && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-indigo-600/5 text-indigo-700 p-4 rounded-2xl border border-indigo-200/50 flex flex-col md:flex-row md:items-center justify-between gap-4 font-sans text-sm"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600 mt-0.5 sm:mt-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold">Salve seus dados permanentemente na nuvem!</h4>
                <p className="text-xs text-indigo-900/60 mt-0.5">Você está operando em Modo de Demonstração. Clique em "Entrar com Google" para habilitar o banco de dados Firebase Firestore seguro e privado.</p>
              </div>
            </div>
            <button
              onClick={loginWithGoogle}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer self-start md:self-auto"
            >
              Conectar Conta Google
            </button>
          </motion.div>
        )}

        {/* Global Toolbar Filters & Lançamento Button */}
        <div className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-neutral-100 dark:border-neutral-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Quick Date Range Selectors */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
            <span className="text-xs font-bold text-neutral-400 dark:text-neutral-500 font-sans uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-emerald-600" />
              Período de Análise
            </span>
            
            {/* Range Presets Pills */}
            <div className="flex bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl border border-neutral-200/60 dark:border-neutral-700 max-w-max">
              {[
                { value: '7-days', label: '7 Dias' },
                { value: 'this-month', label: 'Este Mês' },
                { value: 'last-month', label: 'Mês Passado' },
                { value: 'all-time', label: 'Tudo' }
              ].map((p) => (
                <button
                  key={p.value}
                  onClick={() => applyDatePreset(p.value)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    datePreset === p.value
                      ? 'bg-white dark:bg-neutral-700 text-emerald-700 dark:text-emerald-450 shadow-xs'
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-850 dark:hover:text-neutral-250'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Custom Range calendar inputs */}
            {datePreset !== 'all-time' && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setDatePreset('custom');
                    setStartDate(e.target.value);
                  }}
                  className="px-2.5 py-1.5 border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 dark:text-white rounded-lg text-xs font-semibold focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                />
                <span className="text-xs text-neutral-400 dark:text-neutral-500 font-bold">até</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setDatePreset('custom');
                    setEndDate(e.target.value);
                  }}
                  className="px-2.5 py-1.5 border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 dark:text-white rounded-lg text-xs font-semibold focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            )}
          </div>

          {/* Action buttons list */}
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2.5 mt-2 md:mt-0">
            {/* Inserir Nova Placa Button */}
            <button
              onClick={() => {
                setNewPlateInput('');
                setPlateError('');
                setIsAddPlateOpen(true);
              }}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:text-neutral-200 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 dark:border-neutral-700 shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              title="Cadastrar uma nova placa para lançamentos futuros"
            >
              <Plus className="w-4 h-4 text-slate-500 dark:text-neutral-400" />
              <span>Inserir Nova Placa</span>
            </button>

            {/* Baixar PDF Button */}
            <button
              onClick={() => exportToPDF(filteredEntriesByPeriod)}
              disabled={filteredEntriesByPeriod.length === 0}
              className="px-3.5 py-2 bg-red-50 hover:bg-red-100 border border-red-200 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 dark:border-rose-900 text-red-700 dark:text-rose-400 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
              title="Baixar PDF do faturamento do período"
            >
              <FileDown className="w-4 h-4 text-red-650 dark:text-red-500" />
              <span>Baixar PDF</span>
            </button>

            {/* Baixar EXCEL Button */}
            <button
              onClick={() => exportToExcel(filteredEntriesByPeriod)}
              disabled={filteredEntriesByPeriod.length === 0}
              className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-250 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
              title="Baixar planilha EXCEL do faturamento do período"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-650 dark:text-emerald-450" />
              <span>Baixar EXCEL</span>
            </button>

            {/* Primary Action: Launch Entry */}
            <button
              onClick={handleOpenNewForm}
              className="px-4.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 border border-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Lançar Faturamento</span>
            </button>
          </div>

        </div>

        {/* Charts & Analytical KPI counters */}
        <AnalyticsDashboard entries={filteredEntriesByPeriod} />

        {/* Dynamic searchable table log data */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-display font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-600" />
              Diário Metódico de Lançamentos
            </h3>
          </div>
          
          <BillingTable 
            entries={filteredEntriesByPeriod} 
            onEdit={handleOpenEditForm}
            onDelete={deleteEntry}
            selectedPlateFilter={selectedPlateFilter}
            setSelectedPlateFilter={setSelectedPlateFilter}
          />
        </div>

      </main>

      {/* Footer copyright section */}
      <footer className="bg-neutral-900 text-neutral-400 text-xs py-10 mt-auto border-t border-neutral-800">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="font-display font-medium text-white text-sm">Faturamento Diário por Placa</p>
            <p className="text-[11px] text-neutral-500">Sistema seguro construído sob as diretrizes do banco de dados Firebase Firestore.</p>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="text-neutral-500">Horário Atual (UTC): 2026-06-08 19:42</span>
            <span className="text-emerald-500 font-semibold">• Sistema Ativo</span>
          </div>
        </div>
      </footer>

      {/* Dialog Modals overlay */}
      <AnimatePresence>
        {isFormOpen && (
          <BillingForm 
            onClose={() => setIsFormOpen(false)} 
            editingEntry={editingEntry}
          />
        )}

        {/* Information / Help Dialogue modal */}
        {/* Adicionar Nova Placa modal */}
        {isAddPlateOpen && (
          <div className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-neutral-900 rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-neutral-100 dark:border-neutral-800 flex flex-col"
            >
              <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/30 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-display font-bold text-slate-800 dark:text-neutral-100">
                    Cadastrar Nova Placa
                  </h3>
                  <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-0.5 font-sans">
                    Adicione placas customizadas para faturamento
                  </p>
                </div>
                <button 
                  onClick={() => setIsAddPlateOpen(false)}
                  className="p-1 px-2.5 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all font-bold text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Real-time plate simulation preview card */}
                <div className="flex flex-col items-center justify-center py-4 bg-slate-50 dark:bg-neutral-950/40 rounded-xl border border-slate-100 dark:border-neutral-800/60">
                  <span className="text-[10px] text-neutral-400 dark:text-neutral-500 mb-2 font-bold uppercase tracking-wider font-sans">Visualização da Placa</span>
                  
                  <div className="inline-flex flex-col justify-center items-center bg-white border-3 border-neutral-800 rounded-lg shadow-md p-1.5 h-16 w-48 text-center select-none font-mono">
                    {/* Mercosul top bar */}
                    <div className="w-full bg-blue-650 rounded-t-sm text-[8px] text-white font-sans text-center leading-4 font-semibold -mt-1.5 px-2 flex justify-between items-center h-3 overflow-hidden">
                      <span>BRASIL</span>
                      <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></div>
                    </div>
                    {/* Plate body */}
                    <span className="text-xl font-bold text-neutral-800 tracking-widest uppercase py-1 px-2">
                      {newPlateInput || "AJE9999"}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-neutral-700 dark:text-neutral-350 font-sans block text-left">
                    Código de Identificação da Placa <span className="text-red-500">*</span>
                  </label>
                  <input 
                    type="text"
                    maxLength={7}
                    placeholder="Ex: ABC1D23"
                    value={newPlateInput}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
                      setNewPlateInput(val);
                      setPlateError('');
                    }}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 dark:border-neutral-700 rounded-lg bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono tracking-wider text-center text-lg font-bold"
                  />
                  {plateError && (
                    <p className="text-xs text-red-650 font-semibold font-sans text-left">{plateError}</p>
                  )}
                  <p className="text-[11px] text-neutral-400 dark:text-neutral-500 font-sans text-left">
                    Insira o formato com até 7 dígitos (padrão Mercosul "EUF9G29" ou tradicional "EUF9152" sem hifens).
                  </p>
                </div>
              </div>

              <div className="px-6 py-4 bg-neutral-50 dark:bg-neutral-900/30 border-t border-neutral-100 dark:border-neutral-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddPlateOpen(false)}
                  className="px-4 py-2 border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-350 text-xs font-semibold rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const cleaned = newPlateInput.toUpperCase().trim().replace(/[^A-Z0-9]/g, '');
                    if (cleaned.length < 5 || cleaned.length > 8) {
                      setPlateError('Formato inválido. Identifique com 7 caracteres.');
                      return;
                    }
                    saveCustomPlate(cleaned);
                    setPlatesUpdateNonce(prev => prev + 1);
                    setIsAddPlateOpen(false);
                  }}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all cursor-pointer shadow-xs"
                >
                  Adicionar Placa
                </button>
              </div>
            </motion.div>
          </div>
        )}
        
        {/* original close */}
        {isHelpOpen && (
          <div className="fixed inset-0 bg-neutral-900/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-neutral-100"
            >
              <div className="px-6 py-4.5 bg-neutral-50 border-b border-rose-100 flex justify-between items-center">
                <h4 className="text-base font-display font-semibold text-neutral-800">Como funciona o Faturamento Diário?</h4>
                <button 
                  onClick={() => setIsHelpOpen(false)} 
                  className="p-1 text-neutral-400 hover:text-neutral-600 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                  Fechar
                </button>
              </div>
              <div className="p-6 space-y-4 text-sm text-neutral-600 text-left font-sans">
                <p>Nossa plataforma foi especialmente desenvolvida para gerenciar e consolidar o <strong>faturamento financeiro diário por placa de veículo</strong>.</p>
                
                <h5 className="font-bold text-neutral-800 text-xs uppercase tracking-wider">Principais Funcionalidades</h5>
                <ul className="list-disc pl-5 space-y-1 text-xs">
                  <li><strong>Lançamentos Precisos</strong>: Insira valores, datas, percurso (rota) realizado, número de CT-e de transporte e observações customizadas associadas a cada faturamento de veículo.</li>
                  <li><strong>Filtros Avançados</strong>: Filtre instantaneamente por períodos específicos (últimos 7 dias, mês atual, mês passado ou período customizado).</li>
                  <li><strong>Suporte a Placas</strong>: Atalhos rápidos das 18 placas oficiais solicitadas, além de suporte para inserção manual de qualquer placa.</li>
                  <li><strong>Estatísticas em Tempo Real</strong>: Gráficos de barras demonstrando o comparativo de faturamento de placas e evolução temporal de rotas.</li>
                </ul>

                <h5 className="font-bold text-neutral-800 text-xs uppercase tracking-wider">Segurança e Banco de Dados</h5>
                <p className="text-xs">
                  Apoiado pela infraestrutura do <strong>Firebase FireStore</strong>, cada usuário possui isolamento de banco de dados por meio de regras criptográficas ABAC. Seus registros são totalmente privados e acessíveis mediante o login com sua conta Google.
                </p>
              </div>
              <div className="px-6 py-3.5 bg-neutral-50 border-t border-neutral-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsHelpOpen(false)}
                  className="px-4 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg cursor-pointer hover:bg-emerald-500"
                >
                  Entendi
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

export default function App() {
  return (
    <FirebaseProvider>
      <DashboardContent />
    </FirebaseProvider>
  );
}
