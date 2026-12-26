(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function randomBetween(min, max) {
        return min + Math.random() * (max - min);
    }

    function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    /* ===================================================================== */
    /* FUEGOS ARTIFICIALES DE HELLO KITTY (optimizados para móvil y desktop) */
    /* ===================================================================== */
    class HelloKittyFireworks {
        constructor(canvas) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d', { alpha: true });
            this.width = 0;
            this.height = 0;
            this.isCompact = false;
            this.particles = [];
            this.ambient = [];
            this.rafId = null;
            this.isPaused = false;

            this.resize();
            this.shapePoints = this.buildHelloKittyPoints();
            this.initAmbient();

            let resizeTimer = null;
            window.addEventListener('resize', () => {
                clearTimeout(resizeTimer);
                resizeTimer = setTimeout(() => {
                    const wasCompact = this.isCompact;
                    this.resize();
                    if (wasCompact !== this.isCompact) {
                        this.shapePoints = this.buildHelloKittyPoints();
                    }
                    this.syncAmbientBounds();
                }, 120);
            }, { passive: true });

            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    this.pause();
                } else {
                    this.resume();
                }
            });
        }

        resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            this.width = window.innerWidth;
            this.height = window.innerHeight;
            this.isCompact = this.width < 600;
            this.maxParticles = this.isCompact ? 420 : 820;

            this.canvas.width = Math.round(this.width * dpr);
            this.canvas.height = Math.round(this.height * dpr);
            this.canvas.style.width = this.width + 'px';
            this.canvas.style.height = this.height + 'px';
            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        initAmbient() {
            const count = prefersReducedMotion ? 10 : (this.isCompact ? 18 : 32);
            const colors = ['#ff85b3', '#ff5c93', '#ffb3ce', '#ffd24c', '#ffffff'];
            this.ambient = [];
            for (let i = 0; i < count; i++) {
                this.ambient.push({
                    x: Math.random() * this.width,
                    y: Math.random() * this.height,
                    size: randomBetween(4, 8.5),
                    vy: -randomBetween(0.16, 0.42),
                    vx: randomBetween(-0.12, 0.12),
                    color: colors[i % colors.length],
                    alpha: randomBetween(0.24, 0.56),
                    type: i % 2 === 0 ? 'heart' : 'sparkle',
                    phase: Math.random() * Math.PI * 2,
                });
            }
        }

        syncAmbientBounds() {
            for (const a of this.ambient) {
                if (a.x > this.width) a.x = Math.random() * this.width;
                if (a.y > this.height) a.y = Math.random() * this.height;
            }
        }

        buildHelloKittyPoints() {
            const pts = [];
            const compact = this.isCompact;

            // Contorno de la cabeza
            const headCount = compact ? 54 : 74;
            for (let i = 0; i < headCount; i++) {
                const a = (i / headCount) * Math.PI * 2;
                if ((a > 3.7 && a < 4.35) || (a > 5.05 && a < 5.7)) continue;
                pts.push({
                    x: Math.cos(a) * 1.0,
                    y: Math.sin(a) * 0.78,
                    color: i % 3 === 0 ? '#ffffff' : '#ff5c93',
                    size: compact ? 3.0 : 3.5,
                });
            }

            const segSteps = compact ? 3 : 4;
            const earLeft = [
                [-0.82, -0.44], [-0.94, -0.88], [-0.88, -1.05],
                [-0.72, -0.96], [-0.52, -0.78], [-0.36, -0.68],
            ];
            this.interpolatePath(earLeft, segSteps, '#ff5c93', compact ? 2.9 : 3.3, pts);

            const earRight = [
                [0.82, -0.44], [0.94, -0.88], [0.88, -1.05],
                [0.72, -0.96], [0.52, -0.78], [0.36, -0.68],
            ];
            this.interpolatePath(earRight, segSteps, '#ff5c93', compact ? 2.9 : 3.3, pts);

            // Moño clásico
            const bowPts = compact ? 14 : 20;
            for (let i = 0; i < bowPts; i++) {
                const a = (i / bowPts) * Math.PI * 2;
                pts.push({
                    x: 0.42 + Math.cos(a) * 0.22,
                    y: -0.78 + Math.sin(a) * 0.16,
                    color: '#ff1744',
                    size: compact ? 3.4 : 3.9,
                });
                pts.push({
                    x: 0.78 + Math.cos(a) * 0.22,
                    y: -0.58 + Math.sin(a) * 0.16,
                    color: '#ff1744',
                    size: compact ? 3.4 : 3.9,
                });
            }
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                pts.push({
                    x: 0.60 + Math.cos(a) * 0.10,
                    y: -0.68 + Math.sin(a) * 0.10,
                    color: '#ff5277',
                    size: compact ? 3.5 : 4.0,
                });
            }

            // Ojos
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                pts.push({ x: -0.42 + Math.cos(a) * 0.06, y: 0.06 + Math.sin(a) * 0.09, color: '#4a154b', size: 3.4 });
                pts.push({ x: 0.42 + Math.cos(a) * 0.06, y: 0.06 + Math.sin(a) * 0.09, color: '#4a154b', size: 3.4 });
            }

            // Nariz
            for (let i = 0; i < 9; i++) {
                const a = (i / 9) * Math.PI * 2;
                pts.push({
                    x: Math.cos(a) * 0.10,
                    y: 0.22 + Math.sin(a) * 0.07,
                    color: '#ffb800',
                    size: 3.6,
                });
            }

            // Bigotes
            const whiskerSteps = compact ? 3 : 4;
            const whiskers = [
                [[-0.86, 0.02], [-1.20, -0.05]],
                [[-0.88, 0.16], [-1.24, 0.16]],
                [[-0.84, 0.30], [-1.18, 0.37]],
                [[0.86, 0.02], [1.20, -0.05]],
                [[0.88, 0.16], [1.24, 0.16]],
                [[0.84, 0.30], [1.18, 0.37]],
            ];
            whiskers.forEach(line => this.interpolatePath(line, whiskerSteps, '#d91e5b', 2.8, pts));

            return pts;
        }

        interpolatePath(points, stepsPerSeg, color, size, target) {
            for (let i = 0; i < points.length - 1; i++) {
                const [x0, y0] = points[i];
                const [x1, y1] = points[i + 1];
                for (let s = 0; s <= stepsPerSeg; s++) {
                    const t = s / stepsPerSeg;
                    target.push({
                        x: x0 + (x1 - x0) * t,
                        y: y0 + (y1 - y0) * t,
                        color,
                        size,
                    });
                }
            }
        }

        launchKittyFirework(cx, cy, scale = 1) {
            const safeScale = this.isCompact ? Math.min(scale, 0.92) : scale;
            const marginX = Math.min(this.width * 0.2, 110);
            const marginY = Math.min(this.height * 0.18, 100);
            const x0 = clamp(cx, marginX, Math.max(marginX, this.width - marginX));
            const y0 = clamp(cy, marginY, Math.max(marginY, this.height - marginY));

            const minDim = Math.min(this.width, this.height);
            const baseSpeed = minDim * (this.isCompact ? 0.0082 : 0.0078) * safeScale;
            const now = performance.now();
            const shape = this.shapePoints;
            const extraSparkles = this.isCompact ? 14 : 22;

            const needed = shape.length + extraSparkles;
            if (this.particles.length + needed > this.maxParticles) {
                const trimCount = this.particles.length + needed - this.maxParticles;
                this.particles.splice(0, trimCount);
            }

            for (let i = 0; i < shape.length; i++) {
                const pt = shape[i];
                this.particles.push({
                    x: x0,
                    y: y0,
                    vx: pt.x * baseSpeed + randomBetween(-0.14, 0.14),
                    vy: pt.y * baseSpeed + randomBetween(-0.14, 0.14),
                    color: pt.color,
                    size: pt.size * safeScale,
                    start: now,
                    duration: randomBetween(2000, 2650),
                    gravity: 0.024,
                    drag: 0.955,
                    twinkle: Math.random() * Math.PI * 2,
                });
            }

            const sparkleColors = ['#ff5c93', '#ff1744', '#ffd24c', '#ffffff'];
            for (let i = 0; i < extraSparkles; i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = randomBetween(1.4, 4.0) * safeScale;
                this.particles.push({
                    x: x0,
                    y: y0,
                    vx: Math.cos(a) * sp,
                    vy: Math.sin(a) * sp,
                    color: sparkleColors[i % sparkleColors.length],
                    size: randomBetween(1.8, 3.4),
                    start: now,
                    duration: randomBetween(1300, 1950),
                    gravity: 0.036,
                    drag: 0.96,
                    twinkle: Math.random() * Math.PI * 2,
                });
            }
        }

        drawHeart(x, y, size, color, alpha) {
            const ctx = this.ctx;
            const s = size * 0.1;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(x, y + 3 * s);
            ctx.bezierCurveTo(x, y, x - 5 * s, y, x - 5 * s, y + 3 * s);
            ctx.bezierCurveTo(x - 5 * s, y + 6.5 * s, x, y + 8.5 * s, x, y + 10 * s);
            ctx.bezierCurveTo(x, y + 8.5 * s, x + 5 * s, y + 6.5 * s, x + 5 * s, y + 3 * s);
            ctx.bezierCurveTo(x + 5 * s, y, x, y, x, y + 3 * s);
            ctx.fill();
        }

        drawSparkle(x, y, size, color, alpha) {
            const ctx = this.ctx;
            const inner = size * 0.32;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(x + size, y);
            ctx.lineTo(x + inner * 0.707, y + inner * 0.707);
            ctx.lineTo(x, y + size);
            ctx.lineTo(x - inner * 0.707, y + inner * 0.707);
            ctx.lineTo(x - size, y);
            ctx.lineTo(x - inner * 0.707, y - inner * 0.707);
            ctx.lineTo(x, y - size);
            ctx.lineTo(x + inner * 0.707, y - inner * 0.707);
            ctx.closePath();
            ctx.fill();
        }

        render(now) {
            const ctx = this.ctx;
            ctx.clearRect(0, 0, this.width, this.height);

            // Partículas ambientales suaves
            for (let i = 0; i < this.ambient.length; i++) {
                const a = this.ambient[i];
                if (!prefersReducedMotion) {
                    a.y += a.vy;
                    a.x += a.vx + Math.sin(now * 0.001 + a.phase) * 0.14;
                    if (a.y < -16) {
                        a.y = this.height + 16;
                        a.x = Math.random() * this.width;
                    }
                }
                const pulse = a.alpha * (0.76 + 0.24 * Math.sin(now * 0.002 + a.phase));
                if (a.type === 'heart') {
                    this.drawHeart(a.x, a.y, a.size, a.color, pulse);
                } else {
                    this.drawSparkle(a.x, a.y, a.size * 0.72, a.color, pulse);
                }
            }

            // Partículas de fuegos artificiales (sin save/restore en el bucle)
            let writeIdx = 0;
            for (let i = 0; i < this.particles.length; i++) {
                const p = this.particles[i];
                const t = (now - p.start) / p.duration;
                if (t >= 1) continue;

                p.vx *= p.drag;
                p.vy *= p.drag;
                p.vy += p.gravity;
                p.x += p.vx;
                p.y += p.vy;

                let alpha = t < 0.12 ? t / 0.12 : 1 - Math.pow((t - 0.12) / 0.88, 1.8);
                if (t > 0.55) {
                    alpha *= 0.65 + 0.35 * Math.sin(now * 0.025 + p.twinkle);
                }
                if (alpha <= 0.01) continue;

                ctx.fillStyle = p.color;

                ctx.globalAlpha = alpha * 0.25;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 2.0, 0, Math.PI * 2);
                ctx.fill();

                ctx.globalAlpha = alpha;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();

                this.particles[writeIdx++] = p;
            }
            this.particles.length = writeIdx;
            ctx.globalAlpha = 1;
        }

        start() {
            if (this.rafId !== null) return;
            const loop = (now) => {
                if (this.isPaused) {
                    this.rafId = null;
                    return;
                }
                this.render(now);
                this.rafId = requestAnimationFrame(loop);
            };
            this.rafId = requestAnimationFrame(loop);
        }

        pause() {
            this.isPaused = true;
            if (this.rafId !== null) {
                cancelAnimationFrame(this.rafId);
                this.rafId = null;
            }
        }

        resume() {
            if (!this.isPaused) return;
            this.isPaused = false;
            this.start();
        }
    }

    /* ===================================================================== */
    /* GENERADOR DE PDF VECTORIAL LIGERO (1 hoja A4 exacta, dirigido a Isis) */
    /* ===================================================================== */
    function cleanPdfText(raw) {
        return raw
            .replace(/\s+/g, ' ')
            .replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF]/gu, '')
            .trim();
    }

    function drawPolygon(doc, points, style) {
        if (!points || points.length < 2) return;
        const deltas = [];
        for (let i = 1; i < points.length; i++) {
            deltas.push([
                points[i][0] - points[i - 1][0],
                points[i][1] - points[i - 1][1],
            ]);
        }
        doc.lines(deltas, points[0][0], points[0][1], [1, 1], style, true);
    }

    function drawRotatedEllipse(doc, cx, cy, rx, ry, angleDeg, style) {
        const rad = (angleDeg * Math.PI) / 180;
        const cosA = Math.cos(rad);
        const sinA = Math.sin(rad);
        const steps = 22;
        const pts = [];
        for (let i = 0; i < steps; i++) {
            const t = (i / steps) * Math.PI * 2;
            const ex = Math.cos(t) * rx;
            const ey = Math.sin(t) * ry;
            pts.push([
                cx + ex * cosA - ey * sinA,
                cy + ex * sinA + ey * cosA,
            ]);
        }
        drawPolygon(doc, pts, style);
    }

    function drawVectorHeart(doc, cx, cy, scale, rgb) {
        const steps = 24;
        const pts = [];
        for (let i = 0; i < steps; i++) {
            const t = (i / steps) * Math.PI * 2;
            const hx = 16 * Math.pow(Math.sin(t), 3);
            const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
            pts.push([cx + hx * scale * 0.06, cy + hy * scale * 0.06]);
        }
        doc.setFillColor(rgb[0], rgb[1], rgb[2]);
        drawPolygon(doc, pts, 'F');
    }

    function drawVectorBow(doc, cx, cy, scale, angleDeg) {
        const rad = (angleDeg * Math.PI) / 180;
        const cosA = Math.cos(rad);
        const sinA = Math.sin(rad);
        const offset = 3.1 * scale;

        const lx = cx - offset * cosA;
        const ly = cy - offset * sinA;
        const rx = cx + offset * cosA;
        const ry = cy + offset * sinA;

        doc.setFillColor(255, 59, 122);
        doc.setDrawColor(200, 29, 90);
        doc.setLineWidth(0.32 * scale);

        drawRotatedEllipse(doc, lx, ly, 2.8 * scale, 2.1 * scale, angleDeg, 'FD');
        drawRotatedEllipse(doc, rx, ry, 2.8 * scale, 2.1 * scale, angleDeg, 'FD');

        doc.setFillColor(255, 108, 156);
        doc.circle(cx, cy, 1.45 * scale, 'FD');
    }

    function drawVectorSnowflake(doc, cx, cy, radius) {
        doc.setDrawColor(255, 145, 185);
        doc.setLineWidth(0.35);
        doc.setLineCap('round');
        for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI) / 3;
            const dx = Math.cos(a) * radius;
            const dy = Math.sin(a) * radius;
            doc.line(cx - dx, cy - dy, cx + dx, cy + dy);
        }
        doc.setFillColor(255, 182, 208);
        doc.circle(cx, cy, radius * 0.24, 'F');
    }

    function drawVectorHelloKitty(doc, cx, cy, scale) {
        const s = scale;
        doc.setLineJoin('round');
        doc.setLineCap('round');

        // Orejas (triángulos suaves detrás de la cabeza)
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(216, 74, 126);
        doc.setLineWidth(0.65 * s);
        drawPolygon(doc, [
            [cx - 8.6 * s, cy - 2.6 * s],
            [cx - 10.4 * s, cy - 10.2 * s],
            [cx - 8.8 * s, cy - 10.8 * s],
            [cx - 3.6 * s, cy - 6.8 * s],
        ], 'FD');
        drawPolygon(doc, [
            [cx + 8.6 * s, cy - 2.6 * s],
            [cx + 10.4 * s, cy - 10.2 * s],
            [cx + 8.8 * s, cy - 10.8 * s],
            [cx + 3.6 * s, cy - 6.8 * s],
        ], 'FD');

        // Cabeza
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(216, 74, 126);
        doc.setLineWidth(0.68 * s);
        doc.ellipse(cx, cy + 0.5 * s, 10.4 * s, 8.1 * s, 'FD');

        // Moño sobre la oreja derecha
        drawVectorBow(doc, cx + 5.2 * s, cy - 6.6 * s, 0.92 * s, 22);

        // Ojos
        doc.setFillColor(74, 32, 51);
        doc.ellipse(cx - 4.3 * s, cy + 0.8 * s, 0.85 * s, 1.1 * s, 'F');
        doc.ellipse(cx + 4.3 * s, cy + 0.8 * s, 0.85 * s, 1.1 * s, 'F');

        // Brillo de ojos
        doc.setFillColor(255, 255, 255);
        doc.circle(cx - 4.55 * s, cy + 0.45 * s, 0.28 * s, 'F');
        doc.circle(cx + 4.05 * s, cy + 0.45 * s, 0.28 * s, 'F');

        // Mejillas
        doc.setFillColor(255, 194, 216);
        doc.ellipse(cx - 6.6 * s, cy + 2.4 * s, 1.3 * s, 0.78 * s, 'F');
        doc.ellipse(cx + 6.6 * s, cy + 2.4 * s, 1.3 * s, 0.78 * s, 'F');

        // Nariz amarilla
        doc.setFillColor(255, 208, 72);
        doc.setDrawColor(225, 162, 16);
        doc.setLineWidth(0.32 * s);
        doc.ellipse(cx, cy + 2.1 * s, 1.05 * s, 0.72 * s, 'FD');

        // Bigotes
        doc.setDrawColor(216, 74, 126);
        doc.setLineWidth(0.52 * s);
        doc.line(cx - 12.2 * s, cy - 0.5 * s, cx - 8.7 * s, cy + 0.2 * s);
        doc.line(cx - 12.6 * s, cy + 1.6 * s, cx - 8.8 * s, cy + 1.7 * s);
        doc.line(cx - 11.9 * s, cy + 3.7 * s, cx - 8.5 * s, cy + 3.1 * s);

        doc.line(cx + 12.2 * s, cy - 0.5 * s, cx + 8.7 * s, cy + 0.2 * s);
        doc.line(cx + 12.6 * s, cy + 1.6 * s, cx + 8.8 * s, cy + 1.7 * s);
        doc.line(cx + 11.9 * s, cy + 3.7 * s, cx + 8.5 * s, cy + 3.1 * s);
    }

    function getLetterContent() {
        const bodyNodes = document.querySelectorAll('#letterBody p:not(.letter-closing)');
        const paragraphs = Array.from(bodyNodes)
            .map(el => cleanPdfText(el.textContent || ''))
            .filter(Boolean);

        const closingEl = document.querySelector('#letterBody .letter-closing');
        const closing = closingEl
            ? cleanPdfText(closingEl.textContent || '')
            : 'Y que por último: me gustaría conocerte más jeje';

        return { paragraphs, closing };
    }

    function generateIsisPdf() {
        const jsPDFCtor = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
        if (!jsPDFCtor) {
            throw new Error('jsPDF no está disponible todavía');
        }

        const doc = new jsPDFCtor({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4',
            compress: true,
        });

        doc.setProperties({
            title: 'Carta de Navidad para Isis',
            subject: 'Una cartita navideña especial para Isis',
            author: 'Con mucho cariño para Isis',
            keywords: 'Navidad, Isis, carta, Hello Kitty',
            creator: 'Carta de Navidad para Isis',
        });

        const pageW = 210;
        const pageH = 297;

        // 1. Fondo papel rosado muy suave
        doc.setFillColor(255, 249, 251);
        doc.rect(0, 0, pageW, pageH, 'F');

        // 2. Marco exterior papelería
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(255, 206, 224);
        doc.setLineWidth(2.2);
        doc.roundedRect(10, 10, pageW - 20, pageH - 20, 6, 6, 'FD');

        // 3. Marco interior delicado
        doc.setDrawColor(255, 148, 188);
        doc.setLineWidth(0.55);
        doc.roundedRect(15.5, 15.5, pageW - 31, pageH - 31, 4, 4, 'S');

        // 4. Puntitos pastel ligeros (fondo de papelería, súper comprimible)
        doc.setFillColor(255, 234, 243);
        for (let py = 22; py <= pageH - 22; py += 14) {
            for (let px = 22; px <= pageW - 22; px += 14) {
                doc.circle(px, py, 0.52, 'F');
            }
        }

        // Corazoncitos en las 4 esquinas interiores
        const cornerPink = [255, 148, 188];
        drawVectorHeart(doc, 21.5, 21.5, 1.8, cornerPink);
        drawVectorHeart(doc, pageW - 21.5, 21.5, 1.8, cornerPink);
        drawVectorHeart(doc, 21.5, pageH - 21.5, 1.8, cornerPink);
        drawVectorHeart(doc, pageW - 21.5, pageH - 21.5, 1.8, cornerPink);

        // 5. Encabezado dirigido a Isis
        // Etiqueta superior (ancho ajustado exactamente al texto)
        const pillText = 'Una cartita navideña para ti';
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        const pillW = Math.max(54, doc.getTextWidth(pillText) + 11);

        doc.setFillColor(255, 234, 243);
        doc.setDrawColor(255, 184, 210);
        doc.setLineWidth(0.35);
        doc.roundedRect(25, 26, pillW, 7.6, 3.8, 3.8, 'FD');

        doc.setTextColor(214, 34, 98);
        doc.text(pillText, 25 + pillW / 2, 31.1, { align: 'center' });

        // Título principal
        const titleText = 'Para ti, Isis';
        doc.setFont('times', 'bold');
        doc.setFontSize(28);
        doc.setTextColor(184, 29, 84);
        doc.text(titleText, 25, 45.5);
        const heartX = 25 + doc.getTextWidth(titleText) + 5;
        drawVectorHeart(doc, heartX, 42.1, 2.55, [255, 79, 139]);

        // Subtítulo cálido
        doc.setFont('times', 'italic');
        doc.setFontSize(13.5);
        doc.setTextColor(216, 74, 126);
        doc.text('¡Feliz Navidad!', 25, 53.5);

        // Sello postal de Hello Kitty a la derecha
        doc.setFillColor(255, 245, 249);
        doc.setDrawColor(232, 68, 126);
        doc.setLineWidth(0.5);
        doc.setLineDashPattern([1.8, 1.4], 0);
        doc.roundedRect(149, 23.5, 36, 35.5, 3.5, 3.5, 'FD');
        doc.setLineDashPattern([], 0);

        drawVectorHelloKitty(doc, 167, 39.2, 0.96);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(208, 46, 106);
        doc.text('PARA ISIS', 167, 55.6, { align: 'center' });

        // 6. Divisor ornamental con moño y copos vectoriales
        const divY = 67.5;
        doc.setDrawColor(255, 180, 208);
        doc.setLineWidth(0.45);
        doc.line(25, divY, 88, divY);
        doc.line(122, divY, 185, divY);
        drawVectorSnowflake(doc, 94.5, divY, 2.7);
        drawVectorBow(doc, 105, divY, 0.92, 0);
        drawVectorSnowflake(doc, 115.5, divY, 2.7);

        // 7. Tarjeta del cuerpo de la carta (calculada dinámicamente para 1 sola hoja)
        const { paragraphs, closing } = getLetterContent();

        const cardX = 25;
        const cardW = 160;
        const textPadX = 10;
        const textX = cardX + textPadX;
        const maxTextW = cardW - textPadX * 2;
        const cardTopY = 76;
        const cardMaxBottomY = 228;

        // Ajustar tipografía si el texto cambiara para garantizar 1 sola página
        let fontSize = 12.4;
        let lineStep = 6.95;
        let paraGap = 8.2;
        let wrappedParagraphs = [];
        let contentHeight = 0;

        for (let attempt = 0; attempt < 5; attempt++) {
            doc.setFont('times', 'normal');
            doc.setFontSize(fontSize);
            wrappedParagraphs = paragraphs.map(p => doc.splitTextToSize(p, maxTextW));

            const totalLines = wrappedParagraphs.reduce((sum, lines) => sum + lines.length, 0);
            const totalGaps = Math.max(0, wrappedParagraphs.length - 1) * paraGap;
            contentHeight = totalLines * lineStep + totalGaps;

            if (cardTopY + 12 + contentHeight + 10 <= cardMaxBottomY) {
                break;
            }
            fontSize -= 0.5;
            lineStep -= 0.35;
            paraGap -= 0.7;
        }

        const cardPadY = 12;
        const totalLinesCount = wrappedParagraphs.reduce((sum, lines) => sum + lines.length, 0);
        const paraGapStep = paraGap - lineStep * 0.25;
        const exactTextSpan = Math.max(0, totalLinesCount - 1) * lineStep +
            Math.max(0, wrappedParagraphs.length - 1) * paraGapStep;
        const cardH = Math.min(cardMaxBottomY - cardTopY, exactTextSpan + cardPadY * 2 + 4);

        // Caja blanca suave de la carta
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(255, 212, 228);
        doc.setLineWidth(0.5);
        doc.roundedRect(cardX, cardTopY, cardW, cardH, 4.5, 4.5, 'FD');

        // Imprimir cada párrafo con líneas punteadas sutiles entre párrafos
        doc.setFont('times', 'normal');
        doc.setFontSize(fontSize);
        doc.setTextColor(74, 35, 53);

        let cursorY = cardTopY + cardPadY + 3.2;
        wrappedParagraphs.forEach((lines, idx) => {
            for (let i = 0; i < lines.length; i++) {
                doc.text(lines[i], textX, cursorY);
                cursorY += lineStep;
            }
            if (idx < wrappedParagraphs.length - 1) {
                const sepY = cursorY - lineStep * 0.36;
                doc.setDrawColor(255, 214, 230);
                doc.setLineWidth(0.3);
                doc.setLineDashPattern([1, 1.8], 0);
                doc.line(textX, sepY, textX + maxTextW, sepY);
                doc.setLineDashPattern([], 0);
                cursorY += paraGapStep;
            }
        });

        // 8. Recuadro destacado con el cierre dirigido a Isis
        const footerLineY = 266;
        const closingBoxH = 22;
        const remainingSpace = footerLineY - (cardTopY + cardH);
        const closingBoxY = cardTopY + cardH + Math.max(7, (remainingSpace - closingBoxH) / 2);

        doc.setFillColor(255, 238, 245);
        doc.setDrawColor(255, 179, 206);
        doc.setLineWidth(0.55);
        doc.roundedRect(cardX, closingBoxY, cardW, closingBoxH, 4, 4, 'FD');

        drawVectorBow(doc, cardX + 9.5, closingBoxY + closingBoxH / 2, 0.75, -10);
        drawVectorBow(doc, cardX + cardW - 9.5, closingBoxY + closingBoxH / 2, 0.75, 10);

        doc.setFont('times', 'bolditalic');
        doc.setFontSize(13.8);
        doc.setTextColor(194, 24, 91);
        const closingLines = doc.splitTextToSize('"' + closing + '"', cardW - 34);
        const closingStartY = closingBoxY + (closingBoxH / 2) - ((closingLines.length - 1) * 3.1) + 1.5;
        closingLines.forEach((line, i) => {
            doc.text(line, pageW / 2, closingStartY + i * 6.2, { align: 'center' });
        });

        // 9. Pie de página personal para Isis
        doc.setDrawColor(255, 214, 230);
        doc.setLineWidth(0.4);
        doc.line(25, footerLineY, 185, footerLineY);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(196, 106, 142);
        drawVectorHeart(doc, 27.5, 272.2, 1.55, [232, 68, 126]);
        doc.text('Feliz Navidad, Isis', 31.5, 273.3);
        doc.text('Con mucho cariño para ti', 185, 273.3, { align: 'right' });

        doc.save('Carta_de_Navidad_para_Isis.pdf');
    }

    function launchWelcomeShow(fw) {
        if (prefersReducedMotion) return;
        setTimeout(() => {
            fw.launchKittyFirework(fw.width * 0.5, fw.height * 0.25, 1.08);
        }, 260);
        setTimeout(() => {
            fw.launchKittyFirework(fw.width * 0.22, fw.height * 0.34, 0.82);
        }, 900);
        setTimeout(() => {
            fw.launchKittyFirework(fw.width * 0.78, fw.height * 0.32, 0.82);
        }, 1450);
    }

    function revealParagraphs() {
        const paragraphs = document.querySelectorAll('#letterBody p');
        if (prefersReducedMotion) {
            paragraphs.forEach(p => p.classList.add('revealed'));
            return;
        }
        paragraphs.forEach((p, idx) => {
            setTimeout(() => p.classList.add('revealed'), 220 + idx * 260);
        });
    }

    function setupPdfDownload() {
        const btn = document.getElementById('btnDownloadPdf');
        const statusEl = document.getElementById('pdfStatus');
        if (!btn) return;

        const defaultHint = statusEl ? statusEl.textContent : '';
        let resetTimer = null;

        btn.addEventListener('click', () => {
            const jsPDFReady = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
            if (!jsPDFReady) {
                if (statusEl) {
                    statusEl.textContent = 'Aún cargando el generador de PDF, intenta de nuevo en un segundito…';
                    statusEl.classList.remove('status-hint--success');
                }
                return;
            }

            const originalHtml = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<span>✨ Preparando tu cartita, Isis...</span>';
            clearTimeout(resetTimer);

            requestAnimationFrame(() => {
                try {
                    generateIsisPdf();
                    btn.innerHTML = '<span>✓ ¡Cartita descargada!</span>';
                    if (statusEl) {
                        statusEl.textContent = 'Tu cartita en PDF se descargó ligera y completa para ti, Isis 🎀';
                        statusEl.classList.add('status-hint--success');
                    }
                } catch (err) {
                    console.error('Error al generar el PDF:', err);
                    if (statusEl) {
                        statusEl.textContent = 'Hubo un detalle al generar el PDF. Inténtalo de nuevo.';
                        statusEl.classList.remove('status-hint--success');
                    }
                } finally {
                    resetTimer = setTimeout(() => {
                        btn.disabled = false;
                        btn.innerHTML = originalHtml;
                        if (statusEl) {
                            statusEl.textContent = defaultHint;
                            statusEl.classList.remove('status-hint--success');
                        }
                    }, 2400);
                }
            });
        });
    }

    function init() {
        const canvas = document.getElementById('kittyCanvas');
        const fw = new HelloKittyFireworks(canvas);
        fw.start();

        launchWelcomeShow(fw);
        revealParagraphs();
        setupPdfDownload();

        const btnReplay = document.getElementById('btnReplayFireworks');
        if (btnReplay) {
            btnReplay.addEventListener('click', () => {
                fw.launchKittyFirework(
                    randomBetween(fw.width * 0.22, fw.width * 0.78),
                    randomBetween(fw.height * 0.18, fw.height * 0.42),
                    randomBetween(0.85, 1.08)
                );
            });
        }

        document.addEventListener('click', (e) => {
            if (e.target.closest('button, a')) return;
            fw.launchKittyFirework(e.clientX, e.clientY, 0.88);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
