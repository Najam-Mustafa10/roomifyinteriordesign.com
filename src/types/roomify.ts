export type UserRole = 'customer' | 'designer' | 'admin';

export type InteriorStyle =
  | 'Modern'
  | 'Minimalist'
  | 'Luxury'
  | 'Classic'
  | 'Scandinavian'
  | 'Contemporary'
  | 'Traditional'
  | 'Industrial';

export type RoomSize = 'Small' | 'Medium' | 'Large' | 'Spacious';

export type BudgetRangeKey =
  | 'all'
  | 'under_30k'
  | '30k_50k'
  | '50k_100k'
  | '100k_200k'
  | 'above_200k';

export type PaymentMethod =
  | 'Easypaisa'
  | 'JazzCash'
  | 'Bank Transfer'
  | 'Debit/Credit Card'
  | 'Pay on Consultation';

export type PaymentStatus =
  | 'Pending'
  | 'Under Verification'
  | 'Partially Paid'
  | 'Paid'
  | 'Failed'
  | 'Refunded';

export type ProjectStage =
  | 'Booking Confirmed'
  | 'Initial Consultation'
  | 'Design Planning'
  | 'Final Design Approval'
  | 'Material Selection'
  | 'Interior Work Started'
  | 'Final Finishing'
  | 'Project Completed';

export type BookingStatus =
  | 'Pending Review'
  | 'Accepted'
  | 'Quotation Sent'
  | 'Quotation Accepted'
  | 'Confirmed'
  | 'Rejected'
  | 'Completed';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  role: UserRole;
  avatarInitials: string;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  designCount?: number;
}

export interface ColorSwatch {
  name: string;
  hex: string;
}

export interface Design {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  categoryName: string;
  style: InteriorStyle;
  estimatedCost: number;
  designerFee: number;
  roomSize: RoomSize;
  recommendedDimensions: string;
  estimatedDuration: string;
  rating: number;
  reviewCount: number;
  popularity: number;
  featured: boolean;
  imageUrl: string;
  galleryImages: string[];
  description: string;
  materials: string[];
  furnitureSuggestions: string[];
  lightingSuggestions: string[];
  colorPalette: ColorSwatch[];
  createdAt: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  location: string;
  budgetPKR: number;
  imageUrl: string;
  summary: string;
}

export interface Designer {
  id: string;
  userId?: string;
  name: string;
  title: string;
  experienceYears: number;
  specializations: string[];
  qualifications: string;
  location: string;
  completedProjects: number;
  rating: number;
  reviewCount: number;
  consultationFee: number;
  available: boolean;
  approved: boolean;
  approvalStatus: 'approved' | 'pending' | 'rejected';
  isDemoProfile: boolean;
  bio: string;
  avatarColor: string;
  initials: string;
  availableDates: string[];
  portfolio: PortfolioItem[];
  serviceCharges: { service: string; ratePKR: number }[];
}

export interface QuotationCostBreakdown {
  designFee: number;
  materialCost: number;
  furnitureCost: number;
  laborCost: number;
  additionalCharges: number;
}

export interface Quotation {
  id: string;
  bookingId: string;
  designerId: string;
  customerId: string;
  breakdown: QuotationCostBreakdown;
  totalCost: number;
  estimatedDuration: string;
  notes: string;
  status: 'Pending' | 'Accepted' | 'Revision Requested';
  createdAt: string;
}

export interface Booking {
  id: string;
  bookingCode: string;
  customerId: string;
  customerName: string;
  contactNumber: string;
  email: string;
  projectAddress: string;
  city: string;
  designId?: string;
  designName?: string;
  designerId: string;
  designerName: string;
  roomType: string;
  roomDimensions: string;
  interiorStyle: InteriorStyle;
  budgetPKR: number;
  preferredStartDate: string;
  expectedCompletionDate: string;
  additionalRequirements: string;
  roomPhotoDataUrl?: string;
  aiDesignId?: string;
  aiOriginalPhotoUrl?: string;
  aiRedesignedPhotoUrl?: string;
  aiEstimatedCostBreakdown?: AIRecommendationCostItem[];
  status: BookingStatus;
  createdAt: string;
}

export interface ProjectUpdate {
  id: string;
  stage: ProjectStage;
  progress: number;
  note: string;
  imageUrl?: string;
  updatedBy: string;
  createdAt: string;
}

export interface Project {
  id: string;
  bookingId: string;
  bookingCode: string;
  customerId: string;
  customerName: string;
  designerId: string;
  designerName: string;
  designId?: string;
  designName: string;
  designImageUrl: string;
  aiOriginalPhotoUrl?: string;
  aiRedesignedPhotoUrl?: string;
  projectAddress: string;
  city: string;
  startDate: string;
  expectedCompletionDate: string;
  approvedBudgetPKR: number;
  paidAmountPKR: number;
  paymentStatus: PaymentStatus;
  currentStage: ProjectStage;
  progress: number;
  updates: ProjectUpdate[];
  createdAt: string;
}

export interface Payment {
  id: string;
  invoiceNumber: string;
  bookingId: string;
  projectId?: string;
  customerId: string;
  customerName: string;
  designerId: string;
  amountPKR: number;
  paymentType: 'Advance Payment' | 'Full Payment' | 'Remaining Payment';
  method: PaymentMethod;
  transactionRef: string;
  receiptNote?: string;
  status: PaymentStatus;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  projectId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientId: string;
  text: string;
  attachmentUrl?: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'booking' | 'quotation' | 'payment' | 'project' | 'message';
  read: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  designId?: string;
  designerId: string;
  projectId?: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  verified: boolean;
  approved: boolean;
  createdAt: string;
}

export interface AIRecommendationCostItem {
  item: string;
  estimatedCostPKR: number;
}

export interface PollinationsRoomAnalysis {
  identifiedRoomType: string;
  observedFurniture: string[];
  observedWallColors: string[];
  observedLighting: string;
  observedWindowsAndDoors: string;
  availableSpaceSummary: string;
  summary: string;
  roomAnalysis: string;
  recommendedStyle: string;
  wallColors: ColorSwatch[];
  furnitureSuggestions: string[];
  lightingSuggestions: string[];
  curtainsSuggestions: string[];
  decorSuggestions: string[];
  spaceSavingIdeas: string[];
  lowCostDecorIdeas: string[];
  improvements: string[];
}

export interface AIRecommendationResult {
  id: string;
  userId?: string;
  roomCategory: string;
  budgetPKR: number;
  roomSize: string;
  preferredStyle: string;
  preferredColors: string;
  requirements: string;
  hasUploadedPhoto: boolean;
  uploadedPhotoPreview?: string;
  source: 'pollinations-ai' | 'database-fallback';
  summary: string;
  roomAnalysis: string;
  recommendedStyle: string;
  wallColors: ColorSwatch[];
  furnitureSuggestions: string[];
  lightingSuggestions: string[];
  curtainsSuggestions?: string[];
  decorSuggestions?: string[];
  spaceSavingIdeas: string[];
  lowCostDecorIdeas: string[];
  costBreakdown: AIRecommendationCostItem[];
  totalEstimatedPKR: number;
  estimatedDuration: string;
  recommendedSpecialization: string;
  safetyNotice: string;
  matchedDesigns: Design[];
  createdAt: string;
}

export interface AIGeneratedDesign {
  id: string;
  userId?: string;
  originalImage: string;
  generatedImage: string;
  roomCategory: string;
  interiorStyle: string;
  budget: number;
  estimatedCost: number;
  exceedsBudget: boolean;
  costBreakdown: AIRecommendationCostItem[];
  roomLength?: number;
  roomWidth?: number;
  ceilingHeight?: number;
  measurementUnit: 'ft' | 'm';
  roomAreaLabel?: string;
  colorPreferences: string;
  preserveFurniture: boolean;
  customRequirements: string;
  variationTier: 'budget' | 'standard' | 'premium';
  generationPrompt: string;
  generationStatus: 'completed' | 'failed';
  provider: 'pollinations-klein' | 'pollinations-kontext' | 'pollinations-mai';
  providerModel?: string;
  providerRequestId?: string;
  roomAnalysis?: PollinationsRoomAnalysis;
  errorMessage?: string;
  matchedDesigns: Design[];
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessage {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'New' | 'Reviewed';
  createdAt: string;
}

export interface WebsiteSettings {
  businessName: string;
  tagline: string;
  city: string;
  phone: string;
  whatsapp: string;
  email: string;
  businessHours: string;
  advancePercentage: number;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  action: string;
  target: string;
  createdAt: string;
}
