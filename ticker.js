/* Reloj en un worker: el navegador frena los timers de las pestañas en
   segundo plano, pero no los de un worker. Así el aviso llega a tiempo en PC. */
setInterval(() => postMessage(0), 500);
