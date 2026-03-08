export const Category = {
  TODOS: "Todos",
  COMEDORES: "Comedores",
  DORMITORIOS: "Dormitorios",
  OFICINA: "Oficina",
  ESPECIALES: "Especiales",
} as const;

export type Category = (typeof Category)[keyof typeof Category];

export interface Product {
  id: string;
  name: string;
  description: string;
  category: Category;
  priceRange: string;
  images: string[];
  features: string[];
  material: string;
  dimensions?: string;
  seo?: {
    title?: string;
    description?: string;
    keywords?: string[];
  };
}
export const products: Product[] = [
  {
    id: "comedor-parota-8p",
    name: "Comedor Familiar Estilo Parota (8 Personas)",
    description:
      "Impresionante mesa de gran formato que se convierte en el centro de reuniones familiares. Su diseño robusto captura la esencia natural de la madera de parota, ofreciendo un espacio generoso y sofisticado para ocho comensales.",
    category: Category.COMEDORES,
    priceRange: "$980 - $1.4000",
    images: [
      "/products/comedor1.webp",
      "/products/comedor1_top.webp",
      "/products/comedor1_silla.webp",
    ],
    features: [
      "Capacidad optimizada para 8 personas",
      "Superficie de gran durabilidad con veteado natural",
      "Estructura reforzada para máxima estabilidad",
    ],
    material: "Seike / Laurel",
    seo: {
      title: "Comedor Parota 8 Personas | JR Muebles Quito",
      description:
        "Mesa de comedor familiar estilo parota para 8 personas. Madera sólida de Seike y Laurel con acabados artesanales en Quito.",
      keywords: [
        "comedor 8 personas",
        "estilo parota",
        "muebles quito",
        "comedor madera sólida",
      ],
    },
  },
  {
    id: "comedor-parota-6p",
    name: "Comedor Familiar Estilo Parota (6 Personas)",
    description:
      "El equilibrio perfecto entre presencia y funcionalidad. Este comedor de 6 plazas destaca por su elegancia contemporánea y acabados de alta calidad, ideal para hogares que buscan un toque de distinción natural.",
    category: Category.COMEDORES,
    priceRange: "$680 - $900",
    images: [
      "/products/parota_6p.webp",
      "/products/parota_6p_top.webp",
      "/products/parota_4p_silla.webp",
    ],
    features: [
      "Ideal para familias medianas",
      "Acabado estilo parota de facil mantenimiento",
      "Diseño ergonómico que maximiza el confort",
    ],
    material: "Seike / Laurel",
    seo: {
      title: "Comedor Moderno Parota 6 Puestos | Muebles en Quito",
      description:
        "Elegante comedor de 6 puestos estilo parota. Diseño contemporáneo y alta calidad en maderas nobles. Envío en Quito.",
      keywords: [
        "comedor 6 puestos",
        "muebles modernos quito",
        "comedor madera parota",
        "muebles de comedor",
      ],
    },
  },
  {
    id: "comedor-parota-4p",
    name: "Comedor Familiar Estilo Parota (4 Personas)",
    description:
      "Versatilidad y estilo en formato compacto. Diseñado para espacios modernos, este comedor de 4 puestos mantiene toda la belleza del estilo parota sin comprometer el área disponible en tu hogar.",
    category: Category.COMEDORES,
    priceRange: "$480 - $580",
    images: [
      "/products/parota_4p.webp",
      "/products/parota_4p_top.webp",
      "/products/parota_4p_silla.webp",
    ],
    features: [
      "Dimensiones perfectas para departamentos",
      "Estética moderna y acogedora",
      "Construcción sólida en maderas seleccionadas",
    ],
    material: "Seike / Laurel",
    seo: {
      title: "Comedor Pequeño Parota 4 Personas | Departamentos Quito",
      description:
        "Optimiza tu espacio con este comedor de 4 personas estilo parota. Ideal para departamentos modernos en Quito. Madera sólida.",
      keywords: [
        "comedor 4 personas",
        "comedor para departamento",
        "muebles compactos quito",
        "estilo parota",
      ],
    },
  },
  {
    id: "recibidor-laurel",
    name: "Mueble Recibidor Moderno",
    description:
      "Define la entrada de tu hogar con estilo y orden. Un mueble minimalista y funcional en madera de laurel, diseñado para organizar lo esencial y dar una bienvenida impecable a tus visitas.",
    category: Category.ESPECIALES,
    priceRange: "$150 - $200",
    images: ["/products/recibidor_1.webp"],
    features: [
      "Diseño esbelto ideal para pasillos",
      "Acabado en madera maciza de laurel",
      "Compartimentos discretos para organización",
    ],
    material: "Laurel",
    dimensions: "0.30m (fondo) x 0.75m (alto)",
    seo: {
      title: "Recibidor Moderno de Laurel | Muebles de Entrada Quito",
      description:
        "Recibidor minimalista en madera de laurel sólida. Organiza tu entrada con estilo artesanal hecho en Quito.",
      keywords: [
        "mueble recibidor",
        "consola de entrada",
        "muebles de laurel",
        "decoración quito",
      ],
    },
  },
  {
    id: "comedor-nordico-seike",
    name: "Comedor Estilo Nórdico Seike",
    description:
      "Inspiración escandinava con la nobleza del Seike. Este comedor resalta por su calidez visual y líneas puras, creando un ambiente luminoso y moderno que invita al descanso y la convivencia.",
    category: Category.COMEDORES,
    priceRange: "$680 - $900",
    images: [
      "/products/nordico_seike.webp",
      "/products/nordico_seike_top.webp",
      "/products/nordico_seike_silla.webp",
    ],
    features: [
      "Madera de Seike con veteado exclusivo",
      "Patas anguladas de estilo contemporáneo",
      "Terminado mate de alta resistencia",
    ],
    material: "Seike",
    seo: {
      title: "Comedor Nórdico Seike Madera Sólida | Diseño Escandinavo",
      description:
        "Comedor de diseño nórdico fabricado en madera de Seike premium. Elegancia minimalista y durabilidad. Compra en JR Muebles.",
      keywords: [
        "comedor nordico",
        "muebles de seike",
        "diseño escandinavo quito",
        "comedores modernos",
      ],
    },
  },
  {
    id: "comedor-nordico-laurel",
    name: "Comedor Estilo Nórdico en Laurel",
    description:
      "Belleza natural y durabilidad en madera de laurel. La variante nórdica en laurel ofrece un tono más claro y suave, perfecto para quienes buscan armonía y sencillez en su área de comedor.",
    category: Category.COMEDORES,
    priceRange: "$680 - $980",
    images: [
      "/products/nordico_laurel.webp",
      "/products/nordico_laurel_top.webp",
      "/products/nordico_laurel_silla.webp",
      "/products/nordico_laurel_baul.webp",
    ],
    features: [
      "Fabricado en laurel 100% ecuatoriano",
      "Superficies suaves y redondeadas",
      "Alta resistencia al uso cotidiano",
    ],
    material: "Laurel",
    seo: {
      title: "Comedor Nórdico de Laurel | Muebles Artesanales Quito",
      description:
        "Comedor estilo nórdico en madera de laurel 100% ecuatoriana. Tonos claros y diseño minimalista para tu hogar.",
      keywords: [
        "comedor de laurel",
        "muebles quito",
        "estilo nordico",
        "madera ecuatoriana",
      ],
    },
  },
  {
    id: "comedor-nordico",
    name: "Comedor Estilo Nórdico con Baúl",
    description:
      "La máxima expresión de funcionalidad en el comedor. Incluye un baúl multifuncional que sirve como asiento cómodo y espacio de almacenamiento extra, sin sacrificar el diseño minimalista.",
    category: Category.COMEDORES,
    priceRange: "$780 - $1.050",
    images: [
      "/products/nordico_1.webp",
      "/products/nordico_1_top.webp",
      "/products/nordico_1_silla.webp",
      "/products/nordico_1_baul.webp",
    ],
    features: [
      "Asiento tipo baúl con almacenamiento interno",
      "Optimización inteligente del espacio",
      "Combinación estética de madera y textiles",
    ],
    material: "Laurel",
    seo: {
      title: "Comedor Nórdico con Baúl Multifuncional | Ahorro de Espacio",
      description:
        "Innovador comedor con baúl de almacenamiento. El mejor diseño funcional en madera de laurel. Ideal para optimizar espacios.",
      keywords: [
        "comedor con baúl",
        "muebles multifuncionales quito",
        "ahorro de espacio",
        "comedor laurel",
      ],
    },
  },
  {
    id: "comedor-nordico-6p",
    name: "Comedor Nórdico Doble Fondo (6 Personas)",
    description:
      "Sofisticación técnica con detalle de doble fondo. Este diseño exclusivo aporta una sensación de profundidad y lujo arquitectónico a tu mesa, ideal para comedores de concepto abierto.",
    category: Category.COMEDORES,
    priceRange: "$680 - $980",
    images: [
      "/products/nordico_2.webp",
      "/products/nordico_2_top.webp",
      "/products/nordico_2_silla.webp",
    ],
    features: [
      "Detalle arquitectónico de doble tablero",
      "Estructura robusta para uso intensivo",
      "Acabados en maderas nobles tratadas",
    ],
    material: "Seike / Laurel",
    seo: {
      title: "Comedor Doble Fondo 6 Personas | Lujo Arquitectónico",
      description:
        "Mesa de comedor con diseño de doble tablero. Sofisticación artesanal en Quito para 6 personas. Madera sólida.",
      keywords: [
        "comedor doble fondo",
        "diseño de muebles quito",
        "muebles de lujo",
        "comedor 6 personas",
      ],
    },
  },
  {
    id: "cama-clasico-veladores",
    name: "Juego de Cama Modelo Clásico",
    description:
      "Un refugio de confort tradicional. Este juego completo de dormitorio evoca la elegancia de siempre con maderas macizas de laurel, garantizando un descanso placentero en un ambiente atemporal.",
    category: Category.DORMITORIOS,
    priceRange: "$580 - $680",
    images: [
      "/products/cama_clasica_4.webp",
      "/products/cama_clasica_2.webp",
      "/products/cama_clasica_3.webp",
      "/products/cama_clasica_5.webp",
      "/products/cama_clasica_1.webp",
    ],
    features: [
      "Cabecero de diseño atemporal",
      "Incluye veladores a juego para mayor comodidad",
      "Estructura de madera sólida de larga vida",
    ],
    material: "Laurel",
    seo: {
      title: "Juego de Dormitorio Clásico Laurel | Camas en Quito",
      description:
        "Descanso de lujo con nuestro juego de cama clásico en madera de laurel sólida. Incluye veladores. Calidad artesanal.",
      keywords: [
        "juego de dormitorio quito",
        "cama de laurel",
        "muebles de dormitorio",
        "cama clasica",
      ],
    },
  },
  {
    id: "comedor-redondo-4p",
    name: "Comedor Redondo para Espacios Pequeños",
    description:
      "Favorece la conexión y el diálogo. Su forma circular suaviza las líneas de tu hogar y elimina las esquinas, permitiendo una circulación fluida incluso en los ambientes más reducidos.",
    category: Category.COMEDORES,
    priceRange: "$480 - $620",
    images: [
      "/products/redondo.webp",
      "/products/redondo_top.webp",
      "/products/redondo_silla.webp",
    ],
    features: [
      "Diseño circular que promueve la comunicación",
      "Sin esquinas para mayor seguridad en el hogar",
      "Optimiza espacios pequeños o circulares",
    ],
    material: "Laurel / Seike",
    dimensions: "1.00m de diámetro",
    seo: {
      title: "Comedor Redondo 4 Puestos | Optimización de Espacios",
      description:
        "Mesa redonda ideal para 4 personas. Diseño ergonómico sin esquinas, perfecta para hogares seguros y compactos en Quito.",
      keywords: [
        "comedor redondo",
        "mesa circular quito",
        "comedor pequeño",
        "muebles seguros",
      ],
    },
  },
  {
    id: "cama-lineal-3plz",
    name: "Cama Lineal Extra Grande (3 Plazas)",
    description:
      "La experiencia de un hotel de lujo en tu habitación. Esta cama de tres plazas con diseño lineal moderno ofrece un espacio inigualable para el descanso más exigente y reparador.",
    category: Category.DORMITORIOS,
    priceRange: "$550 - $750",
    images: [
      "/products/cama_lineal_1.webp",
      "/products/cama_lineal_2.webp",
      "/products/cama_lineal_3.webp",
    ],
    features: [
      "Tamaño King para máximo confort",
      "Incluye dos veladores de diseño minimalista",
      "Líneas limpias que aportan modernidad",
    ],
    material: "Laurel / Seike",
    dimensions: "2.10m x 2.10m",
    seo: {
      title: "Cama 3 Plazas King Size Lineal | Dormitorios de Lujo",
      description:
        "Máximo espacio y confort con nuestra cama lineal de 3 plazas. Diseño moderno y robusto en maderas seleccionadas.",
      keywords: [
        "cama 3 plazas quito",
        "cama king size",
        "muebles de dormitorio modernos",
        "cama lineal",
      ],
    },
  },
  {
    id: "cama-colonial-2plz",
    name: "Cama Colonial Tradicional (2 Plazas)",
    description:
      "Carácter y calidez artesanal para tu dormitorio. Fabricada con técnicas tradicionales, esta cama de dos plazas destaca por su robustez y el encanto rústico de la madera finamente trabajada.",
    category: Category.DORMITORIOS,
    priceRange: "$480 - $580",
    images: ["/products/cama_colonial.webp"],
    features: [
      "Estilo rústico colonial auténtico",
      "Madera maciza de alta densidad",
      "Unión de piezas con acabados artesanales",
    ],
    material: "Laurel / Seike",
    dimensions: "2.00m x 1.45m",
    seo: {
      title: "Cama Colonial 2 Plazas Madera Maciza | Estilo Rústico",
      description:
        "Tradición y durabilidad en tu dormitorio. Cama colonial de 2 plazas fabricada artesanalmente en Quito.",
      keywords: [
        "cama colonial",
        "muebles rusticos quito",
        "cama 2 plazas",
        "madera maciza",
      ],
    },
  },
  {
    id: "escritorio-nordico-seyke",
    name: "Escritorio de Trabajo Nórdico",
    description:
      "Optimiza tu productividad con un diseño inspirador. Este escritorio en madera de Seike con bace de laurel combina ergonomía y estética nórdica para crear una zona de estudio o trabajo despejada y profesional.",
    category: Category.OFICINA,
    priceRange: "$320 - $420",
    images: [
      "/products/escritorio_1.webp",
      "/products/escritorio_1_top.webp",
      "/products/escritorio_1_silla.webp",
    ],
    features: [
      "Superficie amplia y libre de distracciones",
      "Estructura ergonómica para largas jornadas",
      "Acabado en madera premium de Seike",
    ],
    material: "Seike",
    dimensions: "1.20m x 0.50m x 0.77m",
    seo: {
      title: "Escritorio Nórdico Seike | Muebles de Oficina Quito",
      description:
        "Trabaja con estilo y comodidad. Escritorio de diseño nórdico en madera de Seike. Ideal para oficina en casa o estudio.",
      keywords: [
        "escritorio nordico",
        "muebles de oficina quito",
        "escritorio de madera",
        "home office quito",
      ],
    },
  },
  {
    id: "mueble-vestidor-laurel",
    name: "Mueble Vestidor Organizador",
    description:
      "Solución inteligente para el cuidado de tus prendas. Un vestidor vertical compacto en laurel que organiza tu ropa y calzado de forma práctica, manteniendo tu dormitorio siempre ordenado.",
    category: Category.DORMITORIOS,
    priceRange: "$150 - $250",
    images: ["/products/vestidor_1.webp", "/products/vestidor_2.webp"],
    features: [
      "Cajonera de suave deslizamiento",
      "División funcional para colgar y doblar",
      "Ahorro inteligente de espacio vertical",
    ],
    material: "Laurel",
    dimensions: "1.80m x 0.60m",
    seo: {
      title: "Vestidor Organizador Compacto Laurel | Orden en casa",
      description:
        "Optimiza tu closet con este vestidor vertical en madera de laurel. Compartimentos para ropa y calzado. Hecho en Quito.",
      keywords: [
        "vestidor de madera",
        "organizador de ropa",
        "muebles de dormitorio quito",
        "closet compacto",
      ],
    },
  },
  {
    id: "comedor-clasico-laurel-160",
    name: "Comedor Clásico Laurel Familiar",
    description:
      "La nobleza de lo tradicional hecha mesa. Un comedor robusto y confiable, diseñado para resistir la intensa actividad diaria manteniendo la calidez natural que solo el laurel puede ofrecer.",
    category: Category.COMEDORES,
    priceRange: "$580 - $750",
    images: ["/products/clasico.webp", "/products/clasico_top.webp"],
    features: [
      "Construcción íntegra en laurel macizo",
      "Resistente a rayas y uso cotidiano",
      "Diseño versátil para todo tipo de hogar",
    ],
    material: "Laurel",
    dimensions: "1.60m x 0.90m x 0.77m",
    seo: {
      title: "Comedor Clásico Laurel Familiar | Muebles Duraderos",
      description:
        "Mesa de comedor clásica y resistente en madera de laurel sólida. Calidad tradicional para el uso diario en Quito.",
      keywords: [
        "comedor clasico",
        "mesa de laurel",
        "muebles resistentes quito",
        "comedor artesanal",
      ],
    },
  },
];
