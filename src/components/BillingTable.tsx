import React, { useState, useMemo } from 'react';
import { BillingEntry, PRESET_PLATES, getCustomPlates } from '../types';
import { 
  ArrowUpDown, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  Edit, 
  Search, 
  Trash2, 
  FilterX, 
  MapPin,
  Hash
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface BillingTableProps {
  entries: BillingEntry[];
  onEdit: (entry: BillingEntry) => void;
  onDelete: (id: string) => void;
  selectedPlateFilter: string;
  setSelectedPlateFilter: (plate: string) => void;
}

type SortField = 'date' | 'amount' | 'plate' | 'percurso' | 'cte';
type SortOrder = 'asc' | 'desc';

export const BillingTable: React.FC<BillingTableProps> = ({ 
  entries, 
  onEdit, 
  onDelete,
  selectedPlateFilter,
  setSelectedPlateFilter
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPercursoFilter, setSelectedPercursoFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  // 1. Filter entries based on search & selectors
  const filteredEntries = useMemo(() => {
    return entries.filter(e => {
      const matchesSearch = 
        e.description?.toLowerCase().includes(searchQuery.toLowerCase()) || 
        e.plate.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.percurso?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.cte?.toLowerCase().includes(searchQuery.toLowerCase());
        
      const matchesPlate = selectedPlateFilter === 'all' || e.plate === selectedPlateFilter;
      const matchesPercurso = selectedPercursoFilter === 'all' || e.percurso === selectedPercursoFilter;
      
      return matchesSearch && matchesPlate && matchesPercurso;
    });
  }, [entries, searchQuery, selectedPlateFilter, selectedPercursoFilter]);

  // Reset pagination if filtered entries changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedPlateFilter, selectedPercursoFilter]);

  // 2. Sort filtered entries
  const sortedEntries = useMemo(() => {
    const list = [...filteredEntries];
    list.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'date') {
        comparison = a.date.localeCompare(b.date);
      } else if (sortField === 'amount') {
        comparison = a.amount - b.amount;
      } else if (sortField === 'plate') {
        comparison = a.plate.localeCompare(b.plate);
      } else if (sortField === 'percurso') {
        const vA = a.percurso || '';
        const vB = b.percurso || '';
        comparison = vA.localeCompare(vB);
      } else if (sortField === 'cte') {
        const vA = a.cte || '';
        const vB = b.cte || '';
        comparison = vA.localeCompare(vB);
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });
    return list;
  }, [filteredEntries, sortField, sortOrder]);

  // 3. Paginate sorted entries
  const paginatedEntries = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedEntries.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedEntries, currentPage, itemsPerPage]);

  const totalPages = Math.max(1, Math.ceil(sortedEntries.length / itemsPerPage));

  // Toggle Sorting helper
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  // Format date helper
  const formatDateString = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-');
    const dateObj = new Date(Number(year), Number(month) - 1, Number(day));
    return dateObj.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Format currency helper
  const formatBRL = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(val);
  };

  // Get distinct percursos present
  const percursosPresent = useMemo(() => {
    const cats = new Set(entries.map(e => e.percurso).filter(Boolean));
    return Array.from(cats) as string[];
  }, [entries]);

  // Export to CSV helper
  const exportToCSV = () => {
    if (sortedEntries.length === 0) return;
    
    // Create headers
    const headers = ['Data', 'Placa', 'Faturamento (R$)', 'Percurso', 'CT-e', 'Observacoes'];
    
    // Create rows
    const rows = sortedEntries.map(e => [
      e.date,
      e.plate,
      e.amount.toString(),
      e.percurso || '',
      e.cte || '',
      `"${(e.description || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `faturamento_placas_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Clean all filters helper
  const clearFilters = () => {
    setSearchQuery('');
    setSelectedPercursoFilter('all');
    setSelectedPlateFilter('all');
  };

  const hasActiveFilters = searchQuery !== '' || selectedPercursoFilter !== 'all' || selectedPlateFilter !== 'all';

  return (
    <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-100 dark:border-neutral-800 shadow-xs overflow-hidden">
      
      {/* Table Filters Header Controls */}
      <div className="p-5 border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Quick Info text */}
          <div>
            <h4 className="text-sm font-display font-semibold text-neutral-800 dark:text-neutral-100">Lançamentos Filtrados</h4>
            <p className="text-xs text-neutral-400 dark:text-neutral-450 mt-0.5">
              Exibindo <span className="font-semibold text-neutral-600 dark:text-neutral-300">{sortedEntries.length}</span> de <span className="font-semibold text-neutral-600 dark:text-neutral-300">{entries.length}</span> registros totais
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-3 py-1.5 border border-dashed border-red-300 text-red-700 bg-red-50 dark:bg-rose-955/20 dark:text-rose-400 text-xs font-semibold rounded-lg hover:bg-red-100 hover:border-red-400 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <FilterX className="w-3.5 h-3.5" />
                Limpar Filtros
              </button>
            )}
            <button
              onClick={exportToCSV}
              disabled={sortedEntries.length === 0}
              className="px-3.5 py-1.5 bg-neutral-850 dark:bg-neutral-800 border dark:border-neutral-700 text-white text-xs font-semibold rounded-lg hover:bg-neutral-700 dark:hover:bg-neutral-750 shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:bg-neutral-100 dark:disabled:bg-neutral-850 disabled:text-neutral-400 disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>
          </div>

        </div>

        {/* Input Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          
          {/* Full Search Bar */}
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-neutral-400 dark:text-neutral-500">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Pesquisar por obs, placa, percurso, CT-e..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 bg-white dark:bg-neutral-900 text-neutral-850 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
            />
          </div>

          {/* Plate Selector Filter */}
          <div className="relative">
            <select
              value={selectedPlateFilter}
              onChange={(e) => setSelectedPlateFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-neutral-600 dark:text-neutral-300"
            >
              <option value="all">Todas as Placas</option>
              {[...PRESET_PLATES, ...getCustomPlates()].map(plate => (
                <option key={plate} value={plate}>Placa: {plate}</option>
              ))}
            </select>
          </div>

          {/* Percurso Selector Filter */}
          <div className="relative">
            <select
              value={selectedPercursoFilter}
              onChange={(e) => setSelectedPercursoFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-neutral-600 dark:text-neutral-300"
            >
              <option value="all">Todos os Percursos</option>
              {percursosPresent.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* Main Responsive Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-neutral-50/70 dark:bg-neutral-950/40 border-b border-neutral-100 dark:border-neutral-800 text-[11px] font-semibold text-neutral-500 dark:text-neutral-405 uppercase tracking-wider">
              <th className="px-6 py-3">
                <button 
                  onClick={() => handleSort('date')}
                  className="flex items-center gap-1 hover:text-neutral-800 transition-colors cursor-pointer font-bold uppercase"
                >
                  Data do Faturamento
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="px-6 py-3">
                <button 
                  onClick={() => handleSort('plate')}
                  className="flex items-center gap-1 hover:text-neutral-800 transition-colors cursor-pointer font-bold uppercase"
                >
                  Placa do Veículo
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="px-6 py-3">
                <button 
                  onClick={() => handleSort('percurso')}
                  className="flex items-center gap-1 hover:text-neutral-800 transition-colors cursor-pointer font-bold uppercase"
                >
                  Percurso
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="px-6 py-3">
                <button 
                  onClick={() => handleSort('cte')}
                  className="flex items-center gap-1 hover:text-neutral-800 transition-colors cursor-pointer font-bold uppercase"
                >
                  CT-e
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="px-6 py-3">Observação / Notas</th>
              <th className="px-6 py-3 text-right">
                <button 
                  onClick={() => handleSort('amount')}
                  className="flex items-center gap-1 ml-auto hover:text-neutral-800 transition-colors cursor-pointer font-bold uppercase"
                >
                  Valor
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="px-6 py-3 text-center">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-sm font-sans text-neutral-700 dark:text-neutral-350">
            <AnimatePresence mode="popLayout">
              {paginatedEntries.map((e) => (
                <motion.tr 
                  key={e.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/20 transition-colors group"
                >
                  {/* Data */}
                  <td className="px-6 py-4.5 font-medium whitespace-nowrap text-neutral-800 dark:text-neutral-100">
                    {formatDateString(e.date)}
                  </td>
                  
                  {/* License Plate Badge */}
                  <td className="px-6 py-4.5 whitespace-nowrap">
                    <div className="inline-flex flex-col justify-center items-center bg-neutral-100 dark:bg-neutral-800 border-2 border-neutral-400 dark:border-neutral-700 rounded-md shadow-xs p-1 h-9 min-w-28 text-center select-none font-mono">
                      {/* Mercosul top blue bar */}
                      <div className="w-full bg-blue-600 rounded-t-sm text-[6px] text-white font-sans text-center leading-3 font-semibold -mt-1 px-1 flex justify-between items-center h-2 overflow-hidden block">
                        <span>BRASIL</span>
                        <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full scale-75"></div>
                      </div>
                      {/* Plate body */}
                      <span className="text-xs font-bold text-neutral-800 dark:text-white tracking-wider py-0.5 px-1">{e.plate}</span>
                    </div>
                  </td>

                  {/* Percurso (Route) */}
                  <td className="px-6 py-4.5 whitespace-nowrap">
                    {e.percurso ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/20 text-emerald-850 dark:text-emerald-405 border border-emerald-100 dark:border-emerald-900/60 max-w-[190px] truncate" title={e.percurso}>
                        <MapPin className="w-3.5 h-3.5 text-emerald-555 flex-shrink-0" />
                        {e.percurso}
                      </span>
                    ) : (
                      <span className="text-neutral-350 dark:text-neutral-600 italic text-xs">Não informado</span>
                    )}
                  </td>

                  {/* CT-e */}
                  <td className="px-6 py-4.5 whitespace-nowrap font-mono text-xs">
                    {e.cte ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-250 dark:border-neutral-700 font-semibold">
                        <Hash className="w-3 h-3 text-neutral-400 dark:text-neutral-500" />
                        {e.cte}
                      </span>
                    ) : (
                      <span className="text-neutral-300 dark:text-neutral-700 italic text-xs">—</span>
                    )}
                  </td>

                  {/* Description */}
                  <td className="px-6 py-4.5 max-w-xs truncate text-neutral-500 dark:text-neutral-405" title={e.description}>
                    {e.description || <span className="text-neutral-300 dark:text-neutral-600 italic">Nenhum comentário</span>}
                  </td>

                  {/* Amount Value */}
                  <td className="px-6 py-4.5 text-right font-semibold text-neutral-800 dark:text-neutral-105 whitespace-nowrap text-base">
                    {formatBRL(e.amount)}
                  </td>

                  {/* Operations Actions */}
                  <td className="px-6 py-4.5 text-center whitespace-nowrap">
                    <div className="flex items-center justify-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => onEdit(e)}
                        className="px-2.5 py-1 text-xs border border-amber-250 dark:border-amber-900/60 hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/30 hover:text-amber-800 dark:hover:text-amber-300 text-amber-700 dark:text-amber-450 bg-amber-50/10 rounded-lg inline-flex items-center gap-1 font-semibold transition-all shadow-xs cursor-pointer"
                        title="Ajustar lançamento"
                      >
                        <Edit className="w-3 h-3 text-amber-600 animate-pulse" />
                        <span>Ajuste</span>
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Tem certeza que deseja remover o lançamento de R$ ${e.amount.toFixed(2)} para a placa ${e.plate}?`)) {
                            onDelete(e.id);
                          }
                        }}
                        className="p-1 px-1.5 border border-neutral-200 dark:border-neutral-750 hover:border-red-300 hover:bg-red-50 dark:hover:bg-rose-950/30 hover:text-red-700 dark:hover:text-red-400 text-neutral-500 dark:text-neutral-400 rounded-lg bg-white dark:bg-neutral-900 transition-all cursor-pointer flex items-center justify-center"
                        title="Deletar faturamento"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>

            {sortedEntries.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-neutral-400 dark:text-neutral-500 font-sans">
                  Nenhum registro encontrado correspondendo aos critérios de filtragem.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {sortedEntries.length > 0 && (
        <div className="px-6 py-4 bg-neutral-50 dark:bg-neutral-900/30 border-t border-neutral-100 dark:border-neutral-850 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="text-xs text-neutral-500 dark:text-neutral-450 font-medium">
            Exibindo de <span className="font-semibold text-neutral-700 dark:text-neutral-300">{Math.min(sortedEntries.length, (currentPage - 1) * itemsPerPage + 1)}</span> a{' '}
            <span className="font-semibold text-neutral-700 dark:text-neutral-300">{Math.min(sortedEntries.length, currentPage * itemsPerPage)}</span> de{' '}
            <span className="font-semibold text-neutral-700 dark:text-neutral-300">{sortedEntries.length}</span> registros
          </div>

          <div className="flex items-center gap-3">
            {/* Items per Page select */}
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-450">
              <span>Registros por página:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 rounded-md py-0.5 px-2 focus:outline-hidden"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>

            {/* Previous Next buttons */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:bg-neutral-50 dark:disabled:bg-neutral-950 disabled:text-neutral-300 dark:disabled:text-neutral-700 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs text-neutral-600 dark:text-neutral-400 font-semibold px-2 font-mono">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:bg-neutral-50 dark:disabled:bg-neutral-950 disabled:text-neutral-300 dark:disabled:text-neutral-700 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
