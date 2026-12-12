# Temari v3 · TM-3 "one sound"

## 1. La idea (versión de dirección creativa)

**Promesa:** "Cualquier sonido se convierte en una canción."

Coges el móvil, golpeas una cuchara contra un vaso, y en un minuto tienes un bucle ambient que es tuyo. Temari no es una app de música: es un pequeño aparato que llevas en el bolsillo para recoger sonidos del mundo y tocarlos.

**Para quién:** gente creativa que no sabe música (fotógrafos, videógrafos, diseñadores, gente que escucha ambient, lo-fi o a Hiroshi Yoshimura) y músicos que quieren un cuaderno de bocetos de bolsillo.

**La restricción creativa:** un sonido, tres maneras de tocarlo.

| Parte | Qué hace | Color |
|---|---|---|
| PULSE | El ataque del sonido se convierte en un kit de 8 golpes (grave, cuerpo, chasquido, tic, swell al revés…). Tocas y se queda grabado en el bucle. | blanco |
| NOTES | El mismo sonido afinado en 8 pads, siempre en escala. | verde |
| CLOUD | El sonido estirado en una nube granular. Tocas un pad y se queda sonando; arrastras en la pantalla para moverte por dentro del sonido. | azul |

**El momento mágico:** cambias el sonido y la canción entera se vuelve a tocar con el nuevo. Mismo ritmo, misma melodía, otro mundo. Un vaso, una cremallera y la puerta de un tren dan tres canciones distintas.

**Diseño industrial:** aluminio cepillado, pantalla de puntos hundida en el cuerpo, cuatro mandos de colores planos, teclas grises con un LED pequeño, el botón bermellón de SAMPLE. Muy poco diseño, geometría simple, paleta básica. Cada color significa algo: blanco = pulso, verde = notas, azul = nube, rojo = grabar.

**Negocio (resumen):** web gratis como "prueba de campo" → app nativa de iPhone de pago único (unos 5,99 €). Marketing con clips cortos de 15 s: "he hecho esto con una cuchara". Cada canción exportada es un anuncio.

## 2. Por qué no funcionaría (crítica)

1. **Empezar grabando es una barrera.** Pedir el micro, buscar un vaso, un sitio silencioso… La mayoría se va antes de oír nada bonito.
2. **Las grabaciones del móvil suenan mal.** Ruido, silencio al principio, volumen bajo, chasquidos.
3. **Un solo sonido cansa rápido.** Tres partes con el mismo timbre pueden sonar monótonas.
4. **El tiempo y la escala asustan.** Si te equivocas de tiempo suena mal y la persona cree que "no sabe".
5. **Miedo a romper algo.** Sin deshacer claro, la gente no experimenta.
6. **El altavoz del móvil no tiene graves.** Los ritmos suenan finos y sin peso.
7. **Interfaz con instrucciones = no es un aparato.** Los tutoriales rompen la magia; sin ninguna guía, nadie sabe por dónde empezar.
8. **Vender una web a 5,99 € no funciona,** y parecerse demasiado a una marca conocida es un riesgo.
9. **Querer hacerlo todo.** Cada función extra resta "aparato".

## 3. Las soluciones

1. **Sonidos de fábrica.** Cinco "objetos" ya cargados (GLASS, BOWL, WOOD, TINE, BREATH), hechos en código. Al abrir suena en un segundo. Grabar es el segundo momento, no el primero.
2. **Limpieza automática al grabar.** Recorta silencios, normaliza, quita graves de ruido, suaviza el principio y el final, y busca el ataque.
3. **VIBE + cuatro mandos.** Kankyō, Lofi, Synth y Kyoto cambian escala, tempo, espacio y "edad" (cinta, saturación, siseo). Y el truco de cambiar el sonido sin perder la canción.
4. **Todo se cuantiza y todo está en escala.** El bucle de dos compases siempre suena; lo que tocas mientras suena se queda grabado en su sitio.
5. **UNDO grande y visible.** Deshace la última pasada; mantenerlo pulsado borra la parte.
6. **THUMP:** el primer pad de PULSE añade un golpe grave sintético debajo del sonido, para que el ritmo tenga peso en el altavoz. Limitador suave en la salida.
7. **Guía sin palabras:** solo parpadea el LED de lo siguiente (primero PLAY, luego los pads). La pantalla enseña lo que pasa: la forma del sonido, los pasos, la nube.
8. **Web primero, gratis.** Si la gente se pone a tocar su propio ritmo sin que nadie le explique nada, se hace la app nativa de pago único. Identidad propia: bola temari, bermellón, kanji, pantalla de puntos. Inspiración en la filosofía, no en productos concretos.
9. **Límite estricto:** 3 partes, 8 pads, 4 mandos, 5 teclas. Nada más en v3.

## 4. La prueba

¿Una persona que nunca ha hecho música se pone a marcar su propio ritmo sin que se lo enseñen? Si sí, esta es la interacción sobre la que construir la app.

## 5. Siguiente (no en v3)
- Varios sonidos por canción (uno por parte) como "modo avanzado".
- Exportar un clip cuadrado de la pantalla de puntos para redes.
- Escenas (A/B) y encadenarlas.
- Efectos "punch-in" (mantener para aplicar).
