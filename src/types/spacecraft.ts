export type AppView = 'landing' | 'studio' | 'results' | 'styles' | 'projects';

export type RoomType =
  | 'Living Room'
  | 'Bedroom'
  | 'Kitchen'
  | 'Bathroom'
  | 'Home Office'
  | 'Dining Room'
  | "Kids' Room";

export type DesignStyleId =
  | 'Modern'
  | 'Minimalist'
  | 'Scandinavian'
  | 'Japandi'
  | 'Luxury'
  | 'Industrial'
  | 'Bohemian'
  | 'Traditional Indian'
  | 'Contemporary'
  | 'Mid-Century Modern';

export type BudgetCategory =
  | 'Furniture'
  | 'Flooring'
  | 'Wall Paint'
  | 'Lighting'
  | 'Decoration'
  | 'Labour'
  | 'Miscellaneous';

export interface ColorSwatch {
  name: string;
  hex: string;
  usage: string;
}

export interface MaterialRecommendation {
  name: string;
  category: string;
  application: string;
  reason: string;
  estimatedPriceInr: number;
  affordableAlternative: string;
}

export interface FurnitureRecommendation {
  name: string;
  material: string;
  dimensions: string;
  estimatedPriceInr: number;
  reason: string;
  affordableAlternative: string;
}

export interface BudgetItem {
  id?: number;
  clientId: string;
  category: BudgetCategory;
  name: string;
  estimatedCost: number;
  quantity: number;
  notes: string;
  isManualOverride: boolean;
}

export interface DesignConcept {
  roomAnalysis: string;
  conceptTitle: string;
  designConcept: string;
  colorPalette: ColorSwatch[];
  materials: MaterialRecommendation[];
  furniture: FurnitureRecommendation[];
  layoutSuggestions: string[];
  lightingRecommendations: string[];
  spaceOptimization: string[];
  budgetItems?: Array<{
    category: BudgetCategory;
    name: string;
    estimatedCost: number;
    quantity: number;
    notes: string;
  }>;
}

export interface StudioFormState {
  projectName: string;
  originalImage: string;
  roomType: RoomType;
  style: DesignStyleId;
  unit: 'ft' | 'm';
  length: string;
  width: string;
  height: string;
  targetBudgetInr: number;
  furniturePreferences: string;
  preferredColors: string;
  materialPreferences: string;
  keepExistingFurniture: boolean;
  additionalInstructions: string;
}

export interface SavedProject {
  id?: number;
  name: string;
  roomType: RoomType | string;
  style: DesignStyleId | string;
  unit: 'ft' | 'm';
  length: string;
  width: string;
  height: string;
  targetBudgetInr: number;
  furniturePreferences: string;
  preferredColors: string;
  materialPreferences: string;
  keepExistingFurniture: boolean;
  additionalInstructions: string;
  originalImage: string;
  redesignedImage: string;
  sourceType: 'ai' | 'demo';
  conceptJson: DesignConcept;
  budgetItems: BudgetItem[];
  imageGenerationWarning?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StyleCatalogItem {
  id: DesignStyleId;
  name: string;
  tagline: string;
  description: string;
  image: string;
  hasDedicatedPhoto: boolean;
  roomCategories: RoomType[];
  palette: ColorSwatch[];
  materials: string[];
  budgetRange: string;
}

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  preferredUnit: 'ft' | 'm';
  defaultBudgetInr: number;
}
