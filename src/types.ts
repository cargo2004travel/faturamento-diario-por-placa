export interface BillingEntry {
  id: string;
  plate: string;
  date: string; // YYYY-MM-DD
  amount: number;
  description?: string;
  category?: string; // Mantido para compatibilidade, mas removido da UI principal
  percurso?: string; // Percurso de faturamento (inserido pelo usuário)
  cte?: string;      // CT-e (Conhecimento de Transporte Eletrônico)
  createdBy: string;
  createdAt: any; // Server Timestamp
  updatedAt: any; // Server Timestamp
}

export const PRESET_PLATES = [
  "EUF9G29",
  "GIN3I96",
  "GJM6A43",
  "IMO3D52",
  "ITG4152",
  "IUD5A43",
  "IXL3377",
  "IXM0J75",
  "JAY2B85",
  "QJF4C48",
  "QYJ8H10",
  "RDU8H11",
  "RDW8D26",
  "RJI3B94",
  "RKX3B72",
  "RLH4F57",
  "RXO4J74",
  "SGC2G33"
] as const;

export type PresetPlate = typeof PRESET_PLATES[number];

export function getCustomPlates(): string[] {
  const saved = localStorage.getItem('faturamento_custom_plates');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.map(p => p.toUpperCase().replace(/[^A-Z0-9]/g, ''));
      }
    } catch (e) {
      console.error("Error loading custom plates", e);
    }
  }
  return [];
}

export function saveCustomPlate(plate: string): boolean {
  const cleaned = plate.toUpperCase().trim().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length < 5 || cleaned.length > 8) return false;
  
  if (PRESET_PLATES.includes(cleaned as any)) {
    return true; // Already a preset plate
  }
  
  const current = getCustomPlates();
  if (current.includes(cleaned)) {
    return true; // Already exists in custom plates
  }
  
  current.push(cleaned);
  localStorage.setItem('faturamento_custom_plates', JSON.stringify(current));
  return true;
}

export const CATEGORIES = [
  { value: "Frete", label: "Frete" },
  { value: "Entrega", label: "Entrega Expressa" },
  { value: "Viagem", label: "Viagem de Longa Distância" },
  { value: "Serviço", label: "Serviço Local" },
  { value: "Outro", label: "Outros Faturamentos" }
];
