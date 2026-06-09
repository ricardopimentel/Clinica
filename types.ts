export interface Procedure {
  id: string;
  title: string;
  category: 'Facial' | 'Corporal' | 'Capilar';
  description: string;
  shortDescription: string;
  price: number;
  duration: number; // in minutes
  image: string;
  updatedAt: string;
}

export interface Appointment {
  id: string;
  clientId?: string;
  date: string;
  clientName: string;
  clientInitials: string;
  whatsapp: string;
  procedure: string;
  period: 'Manhã' | 'Tarde';
  status: 'Pendente' | 'Confirmado' | 'Finalizado' | 'Cancelado';
  scheduledDate?: string;
  scheduledTime?: string;
  professional?: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  birthDate: string;
  description?: string;
  createdAt: string;
}

export interface Transformation {
  id: string;
  patientName: string; // Ou anônimo/iniciais
  procedure: string;
  date: string;
  description: string;
  imageAfter: string;
  tags: string[];
}

export const IMAGES = {
  hero: "https://lh3.googleusercontent.com/aida-public/AB6AXuCvettCOIsKW4jN3d6NMCgAL636CjgCo9BwWJv_FeTciCqzfMUg__alhLF3bFXpJqjxi7_ljTUXErgKhbecrjJ4TNcw577t6xq7mzVy-ti2z-atd5Xj_u_DQwYO9Q85LvLLBujd7IHYUc3VZz-8bz_0wE-UosF7JecVQEUmDoxVHVJcmpDQvllYzlVWWtOo7aFPijqSx9VLlLrlG4auMhjbfYl7e1j-rgWVQkExL_3cnFYp3bM3Sxc170MyMvJ29kgNob1o6UDmlkY",
  doctor: "https://lh3.googleusercontent.com/aida-public/AB6AXuCQsTaUGGHaYYmDNlI8ATDBehwGeLICGSRAfHlAcb4OrAb2jqHY_RYw7F154vwzXPemVZbWd06mS9pdC7niQfV6424U_3riEQeTXMbZvTDNy9NYwPdjISyNspm7UX4ve3YEXbbkjze7nWryd-eV5Box8Ea54hhZLsTZ2WP-kDhfQnaQTeD8kU9QOA4cQCRKKlwma-Wg77eVfFGSrRLpEJ07DxVtK8eFSq0Qfc4l3mJr71l-p224GDet-Z7I5mpfxVFOtnNjuq-Eoow",
  procedures: {
    botox: "https://lh3.googleusercontent.com/aida-public/AB6AXuB_GjNJ9Zn4uCN3The94H8iiAjrJAv5b8VMYn7UmTwPAj4nYFloUfe6d-Wi3CyfpVPRxufdmrl2E0y65D0qBo9Mac-CRn2l2KbLQMSlJhFvuaTPqrGQVT1lRpS7aiDMN6aW64aqz2jEOmO-s9DxFIy9wOSUAvl-Hhjc1kkpxDwb__QBe1jzqP04vNz4986v4PRXS6YD0SUiEXKa5VlI3uSsvCg2oUgMUMSBokf3XMaOl_GtKjh3rjw_tAxbv--Ywu44V_hiF8zo9DI",
    lips: "https://lh3.googleusercontent.com/aida-public/AB6AXuCHOAv2mWic1NpJt9ySn6pvxkBJiCH-cof1I9rX2QTHHX59nvuxVVhUA-G60YG7dRQaZQpsK0j7qjGJcutpUYGup6bjpCrjXKvZboKub5AJ26TvJzVYEt0cI2SftMDblQXAHQVfARv42zTnOMr2czWLYssLMFNhK13WUCl9dR5K4xY-m6QCvv1K2jij1Tnh-iNKAfDhJwtoNC9ex-7JIP6Udq-7dEqEO07qzH1fxobADd9Kzr1iEcdU95iX1_EjCSkNcJq7lLp-jT8",
    laser: "https://lh3.googleusercontent.com/aida-public/AB6AXuDpFyPcTtz2sSEYsY-fjSGrl6-The9Nt9ht7tawgQAUi5OMLFVwLpiE4az7TnWBJD9Qu8Iycg7VAlVIH6pbbNbajN_4RBRv5hLSzClu2QMIDd-OW02OnEzhzKDYvXsSuhce7LmG4Kkabc2gvGxze4Xx-qwb0Ks918iPADaINXevwDA58hYPtKejOUrw-Ey0Cz_s1hjpJeHX1_d2bQHrY1ZakXjg5V2awCG6qoeT2jnn8bUD765X_eKoUKiBGbBOcAevrJfmxVpDF4k",
    bio: "https://lh3.googleusercontent.com/aida-public/AB6AXuDYCCuD8ky1TKBV5OxK_i_uLp9QJT9OO4wIz-xgVcc-KtsG5Mj7PHQ6rmWpJSjGcpd5GeKJXLox1svxMyelV_AU49LPEWsqv2h48ISZk3X9vPnmrBrmK8-m2E1OMsk3qNKlm6LJPZfczHfikV5NJx5kNo4CPSkLXb4bo8PINPq8X76FWUadOnGuofQ9WWDjkXXdhf6McTM-CCX2XDiKC1SrVAS5t9Sl5MvoZof2Cbotl4ZTPPxmpwesfmnw3aI8Qg3fS9dXGphKgic",
    drenagem: "https://lh3.googleusercontent.com/aida-public/AB6AXuAXgeDhqOlPcH16swecnKXa3kD9moqrGAdMVjVrptHvgqHGCM-QyG0RC6P4BpxCSUFIVmZxrb-E9R2CjExH1DdjnBClgRpiIIP8GAbWZ7PVOH6hkGcI2h8kmzCFV9tfUOMx9l29Uzir2M4x11gMYy-I0sAosloy4QVDLues4ueDpFBjwu7to7BGJWXelcLSY_K6I3NpSVqdhvci_VmMQho3JGJvAf-LTp79dKWinD8iylarmUlmwxzKSJ6wBAQLeG9fWPZNG42CH3U",
    lipo: "https://lh3.googleusercontent.com/aida-public/AB6AXuDhEyO2mV5Icv4xi-kf8OkXKixPaONH1StACLDfQFPs-N5aESLosaIoiCo_9QzUmpiRqUjPM1HQV5LF56vT0q21rHoDlYlxkzz5ryCk8wizo2AnubBbIM1jjm5geNBEw0FrXMsxzF4zPfFGDxNhe3KNUjYjlQqpFKlEiHhZHhzVJMC3eANv3cZUh7FHxCleQGGsHxKtW4AlbGzkOB1qCCKTJFRVjSRwkB6sciIcIJp2K2smrQzscAHO1u3GJuAnQcWvGlFXvz4uVZQ",
  }
};

export interface ClinicInfo {
    name: string;
    logo: string;
    heroImage?: string;
    philosophyImage?: string;
    phone: string;
    address: string;
    email: string;
    instagram: string;
    description: string;
}

export interface Professional {
    id: string;
    name: string;
    image: string;
    description: string;
    instagram: string;
    lattes: string;
    phone: string;
    email: string;
    role?: string; // Optional: e.g. "Dermatologista"
}

export interface Anamnesis {
  mainComplaint: string;
  history: string;
  medications: string;
  allergies: string;
  lifestyle: string; 
  observations: string;
}

export type PaymentMethod = 'Crédito' | 'Débito' | 'Dinheiro' | 'PIX' | 'Parcelado';
export type PaymentStatus = 'Pago' | 'Pendente' | 'Parcial';
export type AttendanceStatus = 'Agendado' | 'Confirmado' | 'Em Andamento' | 'Finalizado' | 'Faltou' | 'Cancelado';

export interface Attendance {
  id: string;
  clientId: string;
  clientName: string;
  clientCpf: string;
  professionalId: string;
  professionalName: string;
  procedureId: string;
  procedureName: string;
  date: string;
  time: string;
  notes: string;
  anamnesis?: Anamnesis | null;
  createdAt: string;
  
  // New Fields
  value?: number; // Valor original/base
  finalValue?: number; // Valor final pago
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  status?: AttendanceStatus;
  productsUsed?: string;
  materialCost?: number;
  returnDate?: string;
  photos?: string[];
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  image?: string;
  content: string;
  rating: number;
  active: boolean;
  createdAt: string;
}

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'recepcionista' | 'profissional';
  professionalId?: string; // Optional: Links to a Professional document
  active: boolean;
  createdAt: string;
}