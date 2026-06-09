import React, { useState, useEffect, useMemo } from 'react';
import { useFirebase } from '../context/FirebaseContext';
import { PRESET_PLATES, getCustomPlates, saveCustomPlate } from '../types';
import { BillingEntry } from '../types';
import { Calendar, DollarSign, FileText, Navigation, Hash, X } from 'lucide-react';
import { motion } from 'motion/react';

interface BillingFormProps {
  onClose: () => void;
  editingEntry?: BillingEntry | null;
}

export const BillingForm: React.FC<BillingFormProps> = ({ onClose, editingEntry }) => {
  const { addEntry, updateEntry, entries } = useFirebase();
  const [selectedPlate, setSelectedPlate] = useState<string>('');
  const [amountStr, setAmountStr] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [percurso, setPercurso] = useState<string>('');
  const [cte, setCte] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [plateQuery, setPlateQuery] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Extract unique previous percursos for autocomplete Suggestions
  const existingPercursos = useMemo(() => {
    const list = new Set<string>();
    entries.forEach(e => {
      if (e.percurso && e.percurso.trim()) {
        list.add(e.percurso.trim());
      }
    });
    return Array.from(list);
  }, [entries]);

  useEffect(() => {
    if (editingEntry) {
      setSelectedPlate(editingEntry.plate);
      setPlateQuery(editingEntry.plate);
      setAmountStr(editingEntry.amount.toString());
      setDate(editingEntry.date);
      setDescription(editingEntry.description || '');
      setPercurso(editingEntry.percurso || '');
      setCte(editingEntry.cte || '');
    } else {
      // Pre-populate with today's date in local time zone YYYY-MM-DD
      const today = new Date();
      const offset = today.getTimezoneOffset();
      const localToday = new Date(today.getTime() - (offset * 60 * 1000));
      setDate(localToday.toISOString().split('T')[0]);
    }
  }, [editingEntry]);

  // Combine preset plates with dynamically user-saved custom plates
  const allPlatesList = useMemo(() => {
    return [...PRESET_PLATES, ...getCustomPlates()];
  }, []);

  // Filtering plates based on query
  const filteredPlates = allPlatesList.filter(plate => 
    plate.toLowerCase().includes(plateQuery.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!selectedPlate) {
      setErrorMessage('Por favor, selecione ou insira uma placa.');
      return;
    }

    // Robust parsing of Brazilian Real formats
    let cleanAmountStr = amountStr.trim();
    if (cleanAmountStr.includes(',')) {
      // Has a comma, so comma is the decimal separator (e.g., 1.500,00 or 1500,00)
      // Remove all dots, then replace comma with dot
      cleanAmountStr = cleanAmountStr.replace(/\./g, '').replace(',', '.');
    } else {
      // No comma. Check if dot(s) represent thousand separators.
      // If there are multiple dots (e.g. 1.500.000), they are thousand separators.
      // If there is a single dot followed by exactly 3 digits at the end (e.g. 1.500 or 15.000),
      // it is a thousand separator.
      const dotCount = (cleanAmountStr.match(/\./g) || []).length;
      if (dotCount > 1 || (dotCount === 1 && /^\d+\.\d{3}$/.test(cleanAmountStr))) {
        cleanAmountStr = cleanAmountStr.replace(/\./g, '');
      }
    }

    const numericalAmount = parseFloat(cleanAmountStr);
    if (isNaN(numericalAmount) || numericalAmount <= 0) {
      setErrorMessage('Por favor, informe um valor de faturamento maior que zero.');
      return;
    }

    if (!date) {
      setErrorMessage('Por favor, selecione uma data.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingEntry) {
        await updateEntry(editingEntry.id, {
          plate: selectedPlate,
          amount: numericalAmount,
          date,
          description,
          percurso,
          cte
        });
      } else {
        await addEntry({
          plate: selectedPlate,
          amount: numericalAmount,
          date,
          description,
          percurso,
          cte
        });
      }
      // Save plate to custom plates if it is custom
      saveCustomPlate(selectedPlate);
      onClose();
    } catch (err) {
      setErrorMessage('Erro ao persistir informações no banco de dados.');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2 }}
        className="bg-white dark:bg-neutral-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-neutral-100 dark:border-neutral-800 flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-950/40">
          <div>
            <h3 className="text-lg font-display font-semibold text-neutral-800 dark:text-neutral-50">
              {editingEntry ? 'Editar Lançamento' : 'Novo Faturamento Diário'}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-sans mt-0.5">
              Insira o faturamento de um veículo por placa
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form Scroll */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 no-scrollbar bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200">
          
          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg font-medium">
              {errorMessage}
            </div>
          )}

          {/* Placa selection */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
              <Navigation className="w-4 h-4 text-emerald-600" />
              Placa do Veículo <span className="text-red-500">*</span>
            </label>
            
            {/* Custom Manual Plate input / filter */}
            <div className="flex gap-2">
              <input 
                type="text"
                placeholder="Pesquisar ou inserir placa..."
                value={plateQuery}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
                  setPlateQuery(val);
                  setSelectedPlate(val);
                }}
                className="flex-1 px-3 py-2 text-sm border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-neutral-800 dark:text-neutral-100"
              />
              {selectedPlate && (
                <div className="px-3.5 py-2 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-250 dark:border-emerald-800 text-emerald-800 dark:text-emerald-400 text-sm font-semibold rounded-lg flex items-center gap-1.5">
                  <span>Selecionada:</span>
                  <span className="font-mono tracking-wider bg-white dark:bg-neutral-800 px-2 py-0.5 rounded-sm border border-emerald-350 dark:border-emerald-800 text-neutral-900 dark:text-neutral-100 font-bold block">{selectedPlate}</span>
                </div>
              )}
            </div>

            {/* Tap suggestions grids */}
            <div>
              <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-2 font-medium">Atalhos rápidos de placas cadastradas:</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[140px] overflow-y-auto p-1 bg-neutral-50 dark:bg-neutral-950/40 rounded-lg border border-neutral-200/65 dark:border-neutral-800/85 custom-scroll">
                {filteredPlates.map((plate) => (
                  <button
                    key={plate}
                    type="button"
                    onClick={() => {
                      setSelectedPlate(plate);
                      setPlateQuery(plate);
                    }}
                    className={`py-1.5 px-2 text-center font-mono text-xs font-semibold rounded-md border tracking-wider transition-all cursor-pointer ${
                      selectedPlate === plate
                        ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                        : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-600'
                    }`}
                  >
                    {plate}
                  </button>
                ))}
                {filteredPlates.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedPlate(plateQuery.toUpperCase())}
                    className="col-span-full py-2 text-center text-xs text-neutral-500 dark:text-neutral-400 font-sans hover:bg-neutral-100 dark:hover:bg-neutral-850 rounded-md"
                  >
                    Usar placa digitada "{plateQuery}"
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Valor (Amount) */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                Faturamento (R$) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-neutral-400 dark:text-neutral-500 text-sm font-medium">R$</span>
                <input
                  type="text"
                  placeholder="0,00"
                  value={amountStr}
                  onChange={(e) => {
                    // Let user input decimals
                    const value = e.target.value.replace(/[^0-9.,]/g, '');
                    setAmountStr(value);
                  }}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-neutral-800 dark:text-neutral-100 font-semibold"
                />
              </div>
            </div>

            {/* Data (Date) */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600" />
                Data <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-neutral-800 dark:text-neutral-100 font-sans"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Percurso */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-emerald-600" />
                Percurso (Rota)
              </label>
              <input
                type="text"
                placeholder="Exemplo: Santos x São Paulo"
                value={percurso}
                onChange={(e) => setPercurso(e.target.value)}
                list="prev-percursos"
                className="w-full px-3 py-2 text-sm border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-neutral-800 dark:text-neutral-100"
              />
              <datalist id="prev-percursos">
                {existingPercursos.map((route) => (
                  <option key={route} value={route} />
                ))}
              </datalist>

              {/* Suggestions quick-tap */}
              {existingPercursos.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  <span className="text-[10px] text-neutral-400 dark:text-neutral-500 self-center">Recentes:</span>
                  {existingPercursos.slice(0, 4).map((route) => (
                    <button
                      key={route}
                      type="button"
                      onClick={() => setPercurso(route)}
                      className="px-2 py-0.5 text-[10px] bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/45 hover:text-emerald-700 dark:hover:text-emerald-350 border border-neutral-200 dark:border-neutral-700 hover:border-emerald-300 rounded-md transition-all font-medium cursor-pointer"
                    >
                      {route}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* CT-e */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Hash className="w-4 h-4 text-emerald-600" />
                Campo CT-e
              </label>
              <input
                type="text"
                placeholder="Número do documento CT-e..."
                value={cte}
                onChange={(e) => setCte(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                className="w-full px-3 py-2 text-sm border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-neutral-800 dark:text-neutral-100 font-sans font-medium"
              />
            </div>
          </div>

            {/* Descricao */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-emerald-600" />
                Observações
              </label>
              <textarea
                placeholder="Exemplo: Carga de milho para cooperativa ou viagem ida/volta..."
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, 500))}
                rows={3}
                className="w-full px-3 py-2 text-sm border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-neutral-800 dark:text-neutral-100"
              />
              <div className="text-right text-[10px] text-neutral-400 dark:text-neutral-500">
                {description.length}/500 caracteres
              </div>
            </div>
          
          {/* Footer Controls */}
          <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 bg-white dark:bg-neutral-900 text-sm font-semibold rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-emerald-600 border border-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-500 hover:shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:bg-neutral-300"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin"></span>
                  Salvando...
                </>
              ) : (
                editingEntry ? 'Salvar Alterações' : 'Lançar Faturamento'
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
