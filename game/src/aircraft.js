// The dawn courier biplane from the chase camera: teal fuselage, amber
// canvas wings with cream tips, open cockpit and a scarf that streams
// harder when a gust front is shoving the airframe sideways.

export function drawAircraft(ctx, cx, cy, scale, bank, pitch, time, throttle, gustForce = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank * 0.72);
  ctx.scale(scale, scale * (0.92 - Math.abs(pitch) * 0.14));
  ctx.translate(0, pitch * 22);

  const wingPair = (y, halfSpan, chord, lift) => {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 10, y);
      ctx.lineTo(side * halfSpan, y + lift);
      ctx.lineTo(side * (halfSpan + 8), y + lift + chord * 0.55);
      ctx.lineTo(side * halfSpan * 0.82, y + lift + chord);
      ctx.lineTo(side * 14, y + chord * 0.8);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, y, side * halfSpan, y + chord);
      g.addColorStop(0, '#f7c948'); g.addColorStop(0.7, '#eda93c'); g.addColorStop(1, '#fdf6e3');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(96,54,18,.55)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(146,90,28,.4)'; ctx.lineWidth = 1.4;
      for (let i = 1; i <= 4; i++) {
        const fx = side * halfSpan * i / 5;
        ctx.beginPath(); ctx.moveTo(fx, y + lift * i / 5 + 3);
        ctx.lineTo(fx, y + lift * i / 5 + chord * 0.82); ctx.stroke();
      }
    }
  };

  wingPair(26, 158, 30, 20);
  ctx.strokeStyle = '#5d3a22'; ctx.lineWidth = 4;
  for (const side of [-1, 1]) {
    for (const fx of [58, 112]) {
      ctx.beginPath();
      ctx.moveTo(side * fx, 34 + fx * 0.1);
      ctx.lineTo(side * (fx + 8), -16 + fx * 0.08);
      ctx.stroke();
    }
  }
  wingPair(-34, 182, 34, 16);

  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(side * 188, -4, 6, 0, Math.PI * 2);
    ctx.fillStyle = side < 0 ? '#ff3b30' : '#2ee66b';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14; ctx.fill(); ctx.shadowBlur = 0;
  }

  // Tailplane and teal fin with an amber flash.
  ctx.beginPath();
  ctx.moveTo(-62, 66); ctx.lineTo(62, 66); ctx.lineTo(46, 86); ctx.lineTo(-46, 86); ctx.closePath();
  ctx.fillStyle = '#f3e2b8'; ctx.fill(); ctx.strokeStyle = 'rgba(96,54,18,.5)'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8, 84); ctx.lineTo(0, 28); ctx.lineTo(10, 84); ctx.closePath();
  ctx.fillStyle = '#0f766e'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, 76); ctx.lineTo(1, 44); ctx.lineTo(6, 76); ctx.closePath();
  ctx.fillStyle = '#f7c948'; ctx.fill();

  // Teal fuselage, nose away, tail toward the camera.
  const body = ctx.createLinearGradient(-30, 0, 30, 0);
  body.addColorStop(0, '#0a4f4a'); body.addColorStop(0.38, '#14a08f');
  body.addColorStop(0.62, '#0f8a7a'); body.addColorStop(1, '#083f3c');
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.bezierCurveTo(23, -80, 28, -34, 24, 16);
  ctx.bezierCurveTo(21, 52, 13, 78, 0, 86);
  ctx.bezierCurveTo(-13, 78, -21, 52, -24, 16);
  ctx.bezierCurveTo(-28, -34, -23, -80, 0, -104);
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = 'rgba(6,50,46,.65)'; ctx.lineWidth = 2; ctx.stroke();

  ctx.beginPath(); ctx.moveTo(0, -98); ctx.lineTo(7, 52); ctx.lineTo(0, 80); ctx.lineTo(-7, 52); ctx.closePath();
  ctx.fillStyle = 'rgba(247,201,72,.95)'; ctx.fill();

  // Open cockpit; the scarf streams sideways in a gust, which is the
  // cheapest wind instrument on the whole aeroplane.
  ctx.beginPath(); ctx.ellipse(0, -40, 15, 27, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#33200f'; ctx.fill(); ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -46, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c99a'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -50, 9.5, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#5d3a22'; ctx.fill();
  const scarfLean = gustForce * 0.9;
  ctx.beginPath();
  ctx.moveTo(6, -38);
  ctx.quadraticCurveTo(26 + scarfLean + Math.sin(time * 9) * 5, -26, 36 + scarfLean * 1.5 + Math.sin(time * 7) * 7, -8);
  ctx.quadraticCurveTo(20 + scarfLean, -16, 8, -28);
  ctx.closePath(); ctx.fillStyle = '#ff6b5e'; ctx.fill();

  // Propeller disc, blurred by throttle.
  ctx.save(); ctx.translate(0, -106); ctx.scale(1, 0.22);
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(253,246,227,${0.10 + throttle * 0.13})`; ctx.fill();
  ctx.strokeStyle = 'rgba(253,246,227,.55)'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < 2; i++) {
    const a = time * (16 + throttle * 34) + i * Math.PI;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 50, Math.sin(a) * 50);
    ctx.strokeStyle = 'rgba(70,45,25,.65)'; ctx.lineWidth = 8; ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, -106, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#b8860b'; ctx.fill();

  ctx.restore();
}
