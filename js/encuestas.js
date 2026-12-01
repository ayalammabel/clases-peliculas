(() => {
    'use strict';

    const el = (tag, cls, text) => {
        const x = document.createElement(tag);
        if (cls) x.className = cls;
        if (text !== undefined) x.textContent = text;
        return x;
    };

    const pct = n =>
        new Intl.NumberFormat('es-CO', {
            maximumFractionDigits: 3
        }).format(n) + ' %';

    const button = (text, cls, fn) => {
        const b = el('button', cls, text);
        b.type = 'button';
        b.addEventListener('click', fn);
        return b;
    };

    const note = t => el('p', 'enc-note', t);

    const select = (group, b) => {
        group.querySelectorAll('button').forEach(x =>
            x.setAttribute('aria-pressed', String(x === b))
        );
    };

    // ==========================================
    // CARRUSEL DE PARTICIPACIONES
    // ==========================================

    function testimony(root, title, rows, key, description = '') {

        root.replaceChildren(el('h3', '', title));

        if (description) {
            root.append(note(description));
        }

        const unique = [
            ...new Map(rows.map(r => [r._index, r])).values()
        ];

        if (!unique.length) {
            root.append(note('No hay participaciones asociadas.'));
            return;
        }

        let i = 0;

        const quote = el('blockquote');
        const meta = note('');
        const count = el('span');

        const prev = button('← Anterior', '', () => {
            i--;
            paint();
        });

        const next = button('Siguiente →', '', () => {
            i++;
            paint();
        });

        const paint = () => {
            quote.textContent = unique[i][key];
            meta.textContent = 'Participación ' + unique[i]._index;
            count.textContent = `${i + 1} de ${unique.length}`;

            prev.disabled = i === 0;
            next.disabled = i === unique.length - 1;
        };

        const controls = el('div', 'enc-controls');

        controls.append(prev, count, next);
        root.append(quote, meta, controls);

        paint();
    }

    // ==========================================
    // COMPONENTES GENERALES
    // ==========================================

    function section(root, title, q) {

        const s = el('section', 'enc-section');

        s.append(
            el('h2', '', title),
            el('p', '', q.pregunta)
        );

        root.append(s);

        return s;
    }

    function bar(name, value, max, label, fn) {

        const b = button('', 'enc-bar', fn);
        const r = el('span', 'enc-label');
        const track = el('span', 'enc-track');
        const fill = el('span', 'enc-fill');

        r.append(
            el('span', '', name),
            el('strong', '', label)
        );

        fill.style.width = (value / max * 100) + '%';

        track.append(fill);
        b.append(r, track);

        return b;
    }

    async function load(file) {

        const r = await fetch('data/' + file + '.json');

        if (!r.ok) throw Error(file);

        return (await r.json()).preguntas[0];
    }

    // ==========================================
    // DOCENTES - PREGUNTAS 22 Y 23
    // DISEÑO MINIMALISTA Y PORCENTAJES
    // ==========================================

    function docentes(root, q, n) {

        const s = section(root, q.titulo, q);

        s.classList.add('enc-docentes-minimal');

        s.append(
            note(
                'Selecciona una categoría para explorar las participaciones.'
            )
        );

        const group = el('div', 'enc-bars');
        const detail = el('div', 'enc-detail');

        s.append(
            group,
            note(
                'Base: ' + q.total_respuestas +
                ' docentes. Una respuesta puede estar asociada a varias categorías.'
            ),
            detail
        );

        [...q.categorias]
            .sort((a, b) => b.frecuencia - a.frecuencia)
            .forEach(c => {

                let btn;

                const action = () => {

                    select(group, btn);

                    testimony(
                        detail,
                        c.nombre,
                        c.comentarios,
                        'preg_' + n,
                        c.interpretacion
                    );
                };

                const label = new Intl.NumberFormat('es-CO', {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1
                }).format(
                    c.frecuencia / q.total_respuestas * 100
                ) + ' %';

                btn = bar(
                    c.nombre,
                    c.frecuencia,
                    q.total_respuestas,
                    label,
                    action
                );

                group.append(btn);
            });

        group.firstElementChild?.click();
    }

    // ==========================================
    // ESTUDIANTES - PREGUNTA 27
    // NUBE DE CONCEPTOS
    // ==========================================

    function recuerdos(root, q) {
    
        const s = section(
            root,
            'Recuerdos de la experiencia',
            q
        );
    
        s.classList.add('enc-recuerdos');
    
        s.append(
            note('Explora los conceptos que permanecen en la memoria de los estudiantes.')
        );
    
        const conceptos = [...q.conceptos]
            .sort((a, b) => b.frecuencia - a.frecuencia);
    
        const colores = [
            '#351957',
            '#7654A5',
            '#A16C93',
            '#96712F',
            '#937BB4'
        ];
    
        const ns = 'http://www.w3.org/2000/svg';
    
        const svg = document.createElementNS(ns, 'svg');
    
        svg.setAttribute('class', 'enc-wordcloud');
        svg.setAttribute('role', 'group');
        svg.setAttribute(
            'aria-label',
            'Nube de conceptos recordados por los estudiantes'
        );
    
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
    
        const max = Math.max(
            ...conceptos.map(c => c.frecuencia),
            1
        );
    
        const colocados = [];
    
        const cx = 500;
        const cy = 260;
    
        conceptos.forEach((c, i) => {
    
            const size = 17 + 48 *
                Math.pow(
                    (c.frecuencia - 1) / Math.max(max - 1, 1),
                    0.7
                );
    
            const weight = c.frecuencia > 2 ? 700 : 500;
    
            ctx.font = `${weight} ${size}px Arial`;
    
            const width = ctx.measureText(c.nombre).width + 14;
            const height = size * 1.35;
    
            let x = cx;
            let y = cy;
    
            for (let step = 0; ; step++) {
    
                const angle = step * 0.22 + i * 2.4;
                const radius = step * 0.65;
    
                x = cx + Math.cos(angle) * radius * 1.65;
                y = cy + Math.sin(angle) * radius * 0.8;
    
                const collision = colocados.some(p =>
                    Math.abs(x - p.x) < (width + p.width) / 2 &&
                    Math.abs(y - p.y) < (height + p.height) / 2
                );
    
                if (!collision) break;
            }
    
            colocados.push({
                x,
                y,
                width,
                height
            });
    
            const word = document.createElementNS(ns, 'text');
    
            word.setAttribute('x', x);
            word.setAttribute('y', y);
            word.setAttribute('text-anchor', 'middle');
            word.setAttribute('dominant-baseline', 'central');
            word.setAttribute('font-family', 'Arial, sans-serif');
            word.setAttribute('font-size', size);
            word.setAttribute('font-weight', weight);
            word.setAttribute('fill', colores[i % colores.length]);
            word.setAttribute('tabindex', '0');
    
            word.textContent = c.nombre;
    
            const porcentaje = new Intl.NumberFormat('es-CO', {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1
            }).format(c.frecuencia / 48 * 100);
    
            const tooltip = document.createElementNS(ns, 'title');
    
            tooltip.textContent = `${c.nombre}: ${porcentaje} %`;
    
            word.setAttribute(
                'aria-label',
                tooltip.textContent
            );
    
            word.append(tooltip);
            svg.append(word);
        });
    
        if (colocados.length) {
    
            const minX = Math.min(
                ...colocados.map(p => p.x - p.width / 2)
            ) - 25;
    
            const maxX = Math.max(
                ...colocados.map(p => p.x + p.width / 2)
            ) + 25;
    
            const minY = Math.min(
                ...colocados.map(p => p.y - p.height / 2)
            ) - 25;
    
            const maxY = Math.max(
                ...colocados.map(p => p.y + p.height / 2)
            ) + 25;
    
            svg.setAttribute(
                'viewBox',
                `${minX} ${minY} ${maxX - minX} ${maxY - minY}`
            );
        }
    
        s.append(svg);
    
        s.append(
            note(
                'El tamaño de cada concepto representa su recurrencia ' +
                'en las respuestas. Pasa el cursor sobre una palabra ' +
                'para consultar su porcentaje.'
            )
        );
    
        s.append(
            note(
                'Base: 48 estudiantes. Una respuesta puede contener ' +
                'varios conceptos. Cinco respuestas sin conceptos ' +
                'identificados no se incluyen en la nube.'
            )
        );
    }


    // ==========================================
    // ILUSTRACIONES DE LAS TRES MIRADAS
    // ==========================================

    const art = [

        `<circle cx="50" cy="26" r="13" fill="#f1c84b"/>
         <path d="M25 83Q25 45 50 45Q75 45 75 83Z"
         fill="#bca6d6"/>`,

        `<circle cx="30" cy="30" r="12" fill="#f1c84b"/>
         <circle cx="70" cy="30" r="12" fill="#bca6d6"/>
         <path d="M8 83Q8 48 30 48Q52 48 52 83Z
                  M48 83Q48 48 70 48Q92 48 92 83Z"
         fill="#bca6d6"/>`,

        `<circle cx="76" cy="20" r="11" fill="#f1c84b"/>
         <path d="M0 72L30 25 60 72 80 43 100 72V90H0Z"
         fill="#bca6d6"/>
         <path d="M20 90V63H37V90
                  M43 90V53H60V90
                  M68 90V70H85V90"
         fill="#f1c84b"/>`
    ];

    // ==========================================
    // ESTUDIANTES - PREGUNTA 28
    // CAMBIO DE PERSPECTIVA
    // ==========================================

    function reflexion(root, q) {

        const s = section(
            root,
            'Cambio de perspectiva',
            q
        );

        s.append(note('Base: 48 estudiantes.'));

        const stack = el('div', 'enc-stack');
        const types = el('div', 'enc-bars');
        const typeDetail = el('div', 'enc-detail');

        typeDetail.hidden = true;

        const colors = [
            '#58328c',
            '#987eb7',
            '#d5cddd',
            '#77717e'
        ];

        q.tipos_respuesta.forEach((r, i) => {

            const seg = el('span');

            seg.style.width = r.porcentaje + '%';
            seg.style.background = colors[i];

            stack.append(seg);

            const b = bar(
                r.nombre,
                r.frecuencia,
                48,
                pct(r.porcentaje),
                () => {

                    select(types, b);

                    typeDetail.hidden = false;

                    testimony(
                        typeDetail,
                        r.nombre,
                        r.comentarios,
                        'preg_28'
                    );
                }
            );

            types.append(b);
        });

        s.append(
            stack,
            types,
            typeDetail,
            el('h3', '', 'Más allá de mi propia realidad'),
            note(
                '66,67 % manifestó un cambio total o parcial. ' +
                'Base de las miradas: 32 estudiantes; ' +
                'un ámbito principal por estudiante.'
            )
        );

        const film = el('div', 'enc-film');
        const unknown = el('div');
        const detail = el('div', 'enc-detail');

        s.append(film, unknown, detail);

        function show(a, b) {

            select(film, b);
            select(unknown, b);

            detail.replaceChildren(
                el('h3', '', a.nombre),
                note(
                    pct(a.porcentaje) +
                    ' de los 32 estudiantes'
                )
            );

            const cats = el('div', 'enc-bars');
            const quotes = el('div', 'enc-detail');

            const all = button(
                'Todas las participaciones de esta mirada',
                '',
                () => {

                    select(cats, all);

                    testimony(
                        quotes,
                        a.nombre,
                        a.comentarios,
                        'preg_28'
                    );
                }
            );

            cats.append(all);

            if (a.categorias.length) {

                detail.append(
                    note(
                        'Categorías temáticas: base de 20 estudiantes ' +
                        'con temática identificada. Clasificación múltiple; ' +
                        'incluye asociaciones secundarias.'
                    )
                );

                a.categorias.forEach(c => {

                    const cb = bar(
                        c.nombre,
                        c.frecuencia,
                        20,
                        pct(c.porcentaje),
                        () => {

                            select(cats, cb);

                            testimony(
                                quotes,
                                c.nombre,
                                c.comentarios,
                                'preg_28',
                                'Incluye asociaciones temáticas secundarias cuando corresponde.'
                            );
                        }
                    );

                    cats.append(cb);
                });
            }

            detail.append(cats, quotes);

            all.click();
        }

        q.ambitos.forEach((a, i) => {

            const b = button(
                '',
                i === 3 ? 'enc-unknown' : '',
                () => show(a, b)
            );

            if (i < 3) {

                const svg = document.createElementNS(
                    'http://www.w3.org/2000/svg',
                    'svg'
                );

                svg.setAttribute('viewBox', '0 0 100 100');
                svg.setAttribute('aria-hidden', 'true');

                svg.innerHTML = art[i];

                b.append(
                    svg,
                    el('span', '', a.nombre),
                    el('strong', '', pct(a.porcentaje))
                );

                film.append(b);

            } else {

                b.append(
                    el('span', '', a.nombre + ' · '),
                    el('strong', '', pct(a.porcentaje)),
                    note(
                        'Manifestaron un cambio, pero no precisaron su contenido.'
                    )
                );

                unknown.append(b);
            }
        });

        film.firstElementChild.click();

        s.append(note(q.nota_metodologica));
    }

    // ==========================================
    // INICIALIZACIÓN Y CARGA DE LOS JSON
    // ==========================================

    async function init(id, files, render) {

        const root = document.getElementById(id);

        try {

            const qs = await Promise.all(files.map(load));

            render(root, qs);

        } catch (e) {

            root.replaceChildren(
                note(
                    'No fue posible cargar los resultados de la encuesta. ' +
                    'Verifica los archivos de datos y recarga la página.'
                )
            );

            console.error(e);
        }
    }

    // Encuestas de docentes

    init(
        'enc-docentes',
        [
            'docentes_formulario_p22',
            'docentes_formulario_p23'
        ],
        (r, q) => {
            docentes(r, q[0], 22);
            docentes(r, q[1], 23);
        }
    );

    // Encuestas de estudiantes

    init(
        'enc-estudiantes',
        [
            'estudiantes_formulario_p27',
            'estudiantes_formulario_p28'
        ],
        (r, q) => {
            recuerdos(r, q[0]);
            reflexion(r, q[1]);
        }
    );

})();

