// Em telas altas e estreitas (celular em pé), afasta a câmera para o plot caber na largura.
export function garantirLargura({ camera, controls, alvos, CONFIG, H }) {
  // raio horizontal ocupado ao girar em torno de Y (eixos + rótulos, ou o ponto mais distante)
  let R = H + (CONFIG.rotulosEixos ? 1.5 + CONFIG.rotuloEixoTamanho * 2 : 0);
  for (const a of alvos) {
    const p = a.userData.ponto;
    R = Math.max(R, Math.hypot(p.x, p.y, p.z) + CONFIG.pontoTamanho);
  }

  const aspecto = innerWidth / innerHeight;
  const tanMetade = Math.tan((camera.fov * Math.PI) / 360) * aspecto;
  const margem = CONFIG.margemLateral ?? 0.05;
  const t = (1 - 2 * margem) * tanMetade;   // parte útil da meia-largura
  const distMin = R * Math.sqrt(1 + 1 / (t * t));

  controls.maxDistance = Math.max(CONFIG.zoomMax, distMin * 1.5);
  if (camera.position.length() < distMin) camera.position.setLength(distMin);
}
