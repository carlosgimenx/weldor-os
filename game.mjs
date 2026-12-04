export const normalize = value => String(value ?? '').trim().toUpperCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

export const accessKey = 'KILAS';
export const intro = 'Aún me cuesta creer que hayas conseguido colarte en la Base 04. Por algo confiaba en ti.\n\nVale. Ahora necesitamos entrar en ese terminal. ¿Ves algo por ahí que pueda servirte?';
export const assignment = 'Ya estás dentro. Acuérdate de lo que hablamos antes de que entraras. Hay información reservada en ese sistema y necesito que me la saques. La referencia es Sujeto 08.\n\nTengo constancia de que lo sacaron de la base de madrugada. Necesito saber dónde lo llevaron. Lo que encuentres, me lo envías entero. Ya veré yo qué sirve.\n\nLo difícil ya lo has hecho. Sería una pena haber llegado hasta ahí para volver con las manos vacías.';

export const reports = [
  { fields: ['Número de traslado', 'Hora de salida'], answers: ['014', '03:17'],
    needs: ['mail', 'trash', 'closure'], reply: 'Recibido. Ya tengo la salida. Qué raro. Aquí debería haber firmado alguien al recibirlo.' },
  { fields: ['Vehículo', 'Sector registrado'], answers: ['V-26', 'DARSENA ESTE'],
    needs: ['barriers', 'route'], reply: 'En la orden pone oeste. Y ese lector está en la otra punta. Guarda los dos registros. Quiero ver cuál de ellos firmaron después.' },
  { fields: ['Referencia retirada'], answers: ['AC-41'],
    needs: ['history', 'r02', 'r03'], reply: 'AC-41. Entonces sí hubo un acuse. Pásame la copia anterior. Quiero quedarme con la línea tal como estaba.' },
  { fields: ['Acuse', 'Centro receptor'], answers: ['AC-41', 'NOSOCOMIO'],
    needs: ['receipt'], reply: '¿El Nosocomio? … Sí. Es ahí.' }
];

export function matchesReport(index, values) {
  const report = reports[index];
  return Array.isArray(values) && report && report.answers.length === values.length &&
    report.answers.every((answer, position) => answer === normalize(values[position]));
}

export const records = {
  trash: ['registro_eliminado.txt', 'RECUPERACIÓN PARCIAL\nTRASLADO 014\nGarita Sur\nEl parte asociado se conserva en el índice del terminal.'],
  closure: ['Parte de salida · 014', 'Traslado 014\nCarga: Sujeto 08\nPunto de salida: Garita Sur\nHora: —\nDestino: pendiente de acuse de recepción'],
  barriers: ['Registro de barreras', 'GARITA SUR · TURNO DE NOCHE\n03:12  V-19\n03:17  V-26\n03:28  V-31'],
  route: ['Orden de circulación · V-26', 'Ruta autorizada: Corredor Oeste\nÚltima lectura: L-12, a las 03:21\nUbicación del lector: sin resolver'],
  history: ['Historial de revisiones · 014', 'Registro de versiones del turno. La circular de Secretaría remite al número de revisión publicado en el tablón.'],
  r01: ['Borrador · R-01', 'Traslado 014\nVehículo pendiente de asignación'],
  r02: ['Revisión · R-02', 'Traslado 014\nVehículo V-26\nAcuse de recepción: AC-41'],
  r03: ['Revisión · R-03', 'Traslado 014\nVehículo V-26\nAcuse de recepción: —'],
  receipt: ['Acuse de recepción · AC-41', 'Acuse AC-41\nTraslado 014 · Vehículo V-26\nCentro receptor: C-17\nFirma de recepción: verificada\nAnexo de ingreso archivado por separado'],
  intake: ['Ficha de ingreso', 'Acuse AC-41 · Traslado 014\nSujeto 08 · Ingreso confirmado\nInicio de pruebas: registrado tras la recepción\nRegistro visual: Cámara 02']
};

export const mail = [
  ['Lo de anoche en la sur', [
    ['Mara', 'Teren', '05:42', 'Me han hecho quitar el parte de circulación. Está en la papelera. Si mañana me preguntan por qué abrimos la barrera, les enseño tu firma.'],
    ['Teren', 'Mara', '05:46', 'Enséñasela. Yo abrí cuando me lo ordenaron. La foto del tablón, «Garita Sur · Turno de noche», la hice mientras salían. Y que arreglen de una vez la máquina de fichar. La de la pared va bien.']
  ], 'mail'],
  ['Plano de ronda actualizado', [['Mantenimiento', 'Control de barreras', '05:18', 'He vuelto a subir «Base 04 · Plano de ronda» al tablón. El que está junto al armario sigue siendo el viejo. Si os toca revisar un lector, comprobad el número antes de bajar.']]],
  ['Copia de servicio', [['Secretaría', 'Control de barreras', '04:58', 'Para archivo, usad la revisión que figura al pie del comunicado «Base 04 · Cierre del turno de noche». Si ya habéis impreso un borrador, dejadlo en la bandeja de incidencias.']]],
  ['Códigos de recepción', [['Logística', 'Turno de noche', '04:32', 'Desde esta noche el acuse solo lleva el código del centro. El «Directorio de centros receptores» actualizado está en el tablón.']]],
  ['Café del turno', [['Intendencia', 'Turno de noche', '04:03', 'La cafetera del puesto sur vuelve a funcionar. Dejad de cargar el agua al presupuesto de mantenimiento.']]]
];

export const annexReply = 'Ya tengo la imagen y la ficha. Las Profundidades tienen lo que necesitan. Ahora borra el rastro.';
