import { Appointment, Client, IMAGES, Procedure, Transformation } from "./types";

export const PROCEDURES: Procedure[] = [
  {
    id: '1',
    title: 'Harmonização Facial',
    category: 'Facial',
    description: 'Equilíbrio e simetria para o seu rosto através de pontos estratégicos.',
    shortDescription: 'Reduces the appearance of facial wrinkles.',
    price: 350,
    duration: 30,
    image: IMAGES.procedures.botox,
    updatedAt: '2 days ago'
  },
  {
    id: '2',
    title: 'Preenchimento Labial',
    category: 'Facial',
    description: 'Volume e contorno na medida certa para lábios hidratados e harmônicos.',
    shortDescription: 'Enhance lip volume and shape with premium fillers.',
    price: 400,
    duration: 45,
    image: IMAGES.procedures.lips,
    updatedAt: '3 weeks ago'
  },
  {
    id: '3',
    title: 'Laser Lavieen',
    category: 'Facial',
    description: 'Tecnologia para efeito BB Cream, tratando manchas, poros e textura.',
    shortDescription: 'Laser technique that directs pulsating beams of light.',
    price: 300,
    duration: 45,
    image: IMAGES.procedures.laser,
    updatedAt: '5 days ago'
  },
  {
    id: '4',
    title: 'Bioestimuladores',
    category: 'Corporal',
    description: 'Recupere a firmeza e a qualidade da pele estimulando colágeno.',
    shortDescription: 'Stimulate natural collagen production.',
    price: 600,
    duration: 60,
    image: IMAGES.procedures.bio,
    updatedAt: '1 week ago'
  },
  {
    id: '5',
    title: 'Drenagem Linfática',
    category: 'Corporal',
    description: 'Reduza a retenção de líquidos e melhore a circulação.',
    shortDescription: 'Gentle massage that encourages lymph movement.',
    price: 150,
    duration: 50,
    image: IMAGES.procedures.drenagem,
    updatedAt: '1 week ago'
  },
  {
    id: '6',
    title: 'Lipo Enzimática',
    category: 'Corporal',
    description: 'Procedimento minimamente invasivo para redução de gordura.',
    shortDescription: 'Minimally invasive fat reduction.',
    price: 450,
    duration: 40,
    image: IMAGES.procedures.lipo,
    updatedAt: '2 weeks ago'
  }
];

export const APPOINTMENTS: Appointment[] = [
  {
    id: '1',
    date: '12/10/2023',
    clientName: 'Ana Silva',
    clientInitials: 'AS',
    whatsapp: '(11) 99999-9999',
    procedure: 'Botox Full Face',
    period: 'Manhã',
    status: 'Pendente'
  },
  {
    id: '2',
    date: '12/10/2023',
    clientName: 'Carla Dias',
    clientInitials: 'CD',
    whatsapp: '(11) 98888-8888',
    procedure: 'Harmonização',
    period: 'Tarde',
    status: 'Confirmado'
  },
  {
    id: '3',
    date: '11/10/2023',
    clientName: 'Mariana Souza',
    clientInitials: 'MS',
    whatsapp: '(21) 97777-7777',
    procedure: 'Preenchimento Labial',
    period: 'Manhã',
    status: 'Pendente'
  },
  {
    id: '4',
    date: '11/10/2023',
    clientName: 'Beatriz Lima',
    clientInitials: 'BL',
    whatsapp: '(31) 96666-6666',
    procedure: 'Bioestimulador',
    period: 'Tarde',
    status: 'Finalizado'
  },
  {
    id: '5',
    date: '10/10/2023',
    clientName: 'Fernanda Costa',
    clientInitials: 'FC',
    whatsapp: '(11) 95555-5555',
    procedure: 'Fios de PDO',
    period: 'Manhã',
    status: 'Confirmado'
  }
];

export const CLIENTS: Client[] = [
  {
    id: '1',
    name: 'Ana Silva',
    email: 'ana.silva@email.com',
    whatsapp: '(11) 99999-9999',
    totalSpent: 1250,
    lastVisit: '12/10/2023',
    status: 'Active',
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80'
  },
  {
    id: '2',
    name: 'Carla Dias',
    email: 'carla.dias@email.com',
    whatsapp: '(11) 98888-8888',
    totalSpent: 3400,
    lastVisit: '15/09/2023',
    status: 'Active',
    image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80'
  },
  {
    id: '3',
    name: 'Mariana Souza',
    email: 'mari.souza@email.com',
    whatsapp: '(21) 97777-7777',
    totalSpent: 850,
    lastVisit: '20/08/2023',
    status: 'Inactive',
    image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80'
  },
  {
    id: '4',
    name: 'Beatriz Lima',
    email: 'bia.lima@email.com',
    whatsapp: '(31) 96666-6666',
    totalSpent: 5200,
    lastVisit: '10/10/2023',
    status: 'Active',
    image: 'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80'
  },
  {
    id: '5',
    name: 'Fernanda Costa',
    email: 'nanda.costa@email.com',
    whatsapp: '(11) 95555-5555',
    totalSpent: 2100,
    lastVisit: '05/09/2023',
    status: 'Active',
    image: 'https://images.unsplash.com/photo-1506980595904-70325b7fdd90?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80'
  }
];

export const TRANSFORMATIONS: Transformation[] = [
  {
    id: '1',
    patientName: 'Juliana M.',
    procedure: 'Harmonização Facial',
    date: 'Out 2023',
    description: 'Definição de mandíbula e projeção do mento para um perfil mais equilibrado e elegante.',
    imageAfter: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
    tags: ['Facial', 'Preenchimento']
  },
  {
    id: '2',
    patientName: 'Amanda S.',
    procedure: 'Preenchimento Labial',
    date: 'Set 2023',
    description: 'Hidratação profunda e volume sutil, respeitando o formato original dos lábios.',
    imageAfter: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
    tags: ['Lábios', 'Naturalidade']
  },
  {
    id: '3',
    patientName: 'Roberta C.',
    procedure: 'Bioestimulador de Colágeno',
    date: 'Ago 2023',
    description: 'Recuperação da firmeza da pele e melhora significativa da textura e viço.',
    imageAfter: 'https://images.unsplash.com/photo-1515377905703-c4788e51af15?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
    tags: ['Rejuvenescimento', 'Pele']
  }
];