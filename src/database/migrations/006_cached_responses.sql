-- Tabla para cachear respuestas frecuentes
-- Ahorra hasta 70% en tokens reutilizando respuestas a preguntas comunes
CREATE TABLE IF NOT EXISTS cached_responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question TEXT NOT NULL,
  question_normalized TEXT NOT NULL, -- Versión normalizada para matching
  answer TEXT NOT NULL,
  embedding_text TEXT, -- Texto usado para generar embedding (opcional)
  category TEXT, -- Categoría: 'faq', 'product', 'info', etc.
  hits INTEGER DEFAULT 0, -- Contador de veces que se usó
  last_used_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices para búsquedas rápidas
CREATE INDEX IF NOT EXISTS idx_cached_question_normalized ON cached_responses(question_normalized);
CREATE INDEX IF NOT EXISTS idx_cached_category ON cached_responses(category);
CREATE INDEX IF NOT EXISTS idx_cached_hits ON cached_responses(hits DESC);

-- Pre-cargar FAQs comunes de JR Muebles
INSERT INTO cached_responses (question, question_normalized, answer, category) VALUES
  (
    '¿Dónde están ubicados?',
    'donde estan ubicados',
    '📍 Estamos en el sur de Quito, Av. Rumichaca Ñan y Cusubamba (al lado de la escuela CELCIS).
Ver en Google Maps: https://maps.app.goo.gl/dN7fRuacg6HVAjEj9
¿Te gustaría visitarnos o prefieres ver el catálogo? https://jrmuebles.vercel.app/catalogo',
    'faq'
  ),
  (
    '¿Cuál es la ubicación?',
    'cual es la ubicacion',
    '📍 Estamos en el sur de Quito, Av. Rumichaca Ñan y Cusubamba (al lado de la escuela CELCIS).
Ver en Google Maps: https://maps.app.goo.gl/dN7fRuacg6HVAjEj9
¿Te gustaría visitarnos o prefieres ver el catálogo? https://jrmuebles.vercel.app/catalogo',
    'faq'
  ),
  (
    '¿Formas de pago?',
    'formas de pago',
    '💳 Aceptamos 50% anticipo y 50% contra entrega. Puedes pagar con Payphone (todas las tarjetas: Visa, Mastercard, Amex) - aplica 8% recargo para crédito. Más info: https://payphone.app/para-personas',
    'faq'
  ),
  (
    '¿Cómo puedo pagar?',
    'como puedo pagar',
    '💳 Aceptamos 50% anticipo y 50% contra entrega. Puedes pagar con Payphone (todas las tarjetas: Visa, Mastercard, Amex) - aplica 8% recargo para crédito. Más info: https://payphone.app/para-personas',
    'faq'
  ),
  (
    '¿Hacen envíos?',
    'hacen envios',
    '🚚 Sí. Envío gratis en el sur de Quito (Quitumbe–Villaflora). Para el resto de la ciudad y provincias hay costo variable (provincias vía Tramaco). ¿A qué zona necesitas el envío?',
    'faq'
  ),
  (
    '¿Cuánto demora?',
    'cuanto demora',
    '⏱ Muebles personalizados: ~3 semanas. Si tenemos en stock: entrega inmediata. ¿Qué te interesa? Puedo verificar disponibilidad.',
    'faq'
  ),
  (
    '¿Tiempo de entrega?',
    'tiempo de entrega',
    '⏱ Muebles personalizados: ~3 semanas. Si tenemos en stock: entrega inmediata. ¿Qué te interesa? Puedo verificar disponibilidad.',
    'faq'
  ),
  (
    '¿Quién es el Maestro Jorge?',
    'quien es el maestro jorge',
    'El Maestro Jorge Ronda trabajó en el Palacio de Gobierno y tiene décadas de experiencia en carpintería fina. Conoce más sobre él aquí: https://jrmuebles.vercel.app/nosotros',
    'faq'
  ),
  (
    '¿Hacen muebles a medida?',
    'hacen muebles a medida',
    'Sí, todos nuestros muebles se pueden personalizar según tus medidas y diseño. ¿Qué tipo de mueble necesitas? Te ayudo con opciones y precios.',
    'faq'
  ),
  (
    '¿Qué materiales usan?',
    'que materiales usan',
    'Trabajamos con **MDF** (económico), **Laurel** (equilibrio calidad-precio, madera ecuatoriana), y **Seike** (premium, muy resistente). ¿Para qué tipo de mueble lo necesitas?',
    'faq'
  );
