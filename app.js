/* ==========================================================================
   ESTUDIO LUMIÈRE - ACTIVIDAD DE APRENDIZAJE 2 (AA2)
   Módulo JS modular: variables/tipos, control de flujo, DOM y eventos
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const CLAVE_RESERVAS = "lumiere_reservas_aa2";
  const PRECIO_PERSONA_EXTRA = 35;
  const LIMITE_PERSONAS_BASE = 2;

  // Catálogo único para evitar redundancias entre cotizador y reservas
  const CATALOGO_PAQUETES = {
    retrato: { nombre: "Retrato en Estudio", precio: 150 },
    comercial: { nombre: "Sesión Comercial y Marca", precio: 280 },
    completa: { nombre: "Producción Completa", precio: 420 }
  };

  const RESERVAS_INICIALES = [
    {
      codigo: "LUM-1042",
      cliente: "Camila Mendoza",
      correo: "camila@correo.com",
      paquete: "Sesión Comercial y Marca",
      fecha: "2026-12-05",
      turno: "Mañana (09:00 - 12:00)",
      total: 280,
      estado: "Confirmada"
    },
    {
      codigo: "LUM-1089",
      cliente: "Diego Salazar",
      correo: "diego@correo.com",
      paquete: "Retrato en Estudio",
      fecha: "2026-12-08",
      turno: "Tarde (14:00 - 17:00)",
      total: 150,
      estado: "Pendiente"
    }
  ];

  // --- Funciones de persistencia y conversión de datos ---
  function obtenerReservas() {
    const raw = localStorage.getItem(CLAVE_RESERVAS);
    if (!raw) {
      localStorage.setItem(CLAVE_RESERVAS, JSON.stringify(RESERVAS_INICIALES));
      return [...RESERVAS_INICIALES];
    }
    return JSON.parse(raw);
  }

  function guardarReservas(lista) {
    localStorage.setItem(CLAVE_RESERVAS, JSON.stringify(lista));
  }

  function obtenerDatosPaquete(codigoPaquete) {
    let nombre = CATALOGO_PAQUETES.retrato.nombre;
    let precio = CATALOGO_PAQUETES.retrato.precio;

    switch (codigoPaquete) {
      case "comercial":
        nombre = CATALOGO_PAQUETES.comercial.nombre;
        precio = CATALOGO_PAQUETES.comercial.precio;
        break;
      case "completa":
        nombre = CATALOGO_PAQUETES.completa.nombre;
        precio = CATALOGO_PAQUETES.completa.precio;
        break;
      case "retrato":
      default:
        nombre = CATALOGO_PAQUETES.retrato.nombre;
        precio = CATALOGO_PAQUETES.retrato.precio;
        break;
    }

    return { nombre, precio };
  }

  // --- Manipulación del DOM: contenido, atributos y clases ---
  function actualizarEstadoMensaje(contenedor, texto, tipo) {
    if (!contenedor) return;
    contenedor.textContent = texto;
    contenedor.setAttribute("data-estado-alerta", tipo);
    contenedor.setAttribute("aria-live", "polite");
    contenedor.classList.remove("alerta-ok", "alerta-error");
    contenedor.style.display = "block";

    if (tipo === "ok") {
      contenedor.classList.add("alerta-ok");
      contenedor.style.background = "#ECFDF5";
      contenedor.style.color = "#065F46";
      contenedor.style.border = "1px solid #10B981";
    } else {
      contenedor.classList.add("alerta-error");
      contenedor.style.background = "#FEF2F2";
      contenedor.style.color = "#991B1B";
      contenedor.style.border = "1px solid #EF4444";
    }
  }

  // --- Módulo 1: Cotizador dinámico (servicios_fotograficos.html) ---
  function inicializarCotizador() {
    const selPaquete = document.querySelector("#cotizador-paquete");
    const inpPersonas = document.querySelector("#cotizador-personas");
    const checksExtras = document.querySelectorAll(".check-extra");
    const outSubtotal = document.querySelector("#resumen-subtotal");
    const outDescuento = document.querySelector("#resumen-descuento");
    const outTotal = document.querySelector("#resumen-total");
    const outPromo = document.querySelector("#mensaje-promo");

    if (!selPaquete || !outTotal) return;

    function calcularYMostrar(origenEvento) {
      const precioBase = Number(selPaquete.value) || 0;
      const cantidadPersonas = Math.max(1, Number(inpPersonas ? inpPersonas.value : 1) || 1);

      let sumaExtras = 0;
      let cantidadExtrasActivos = 0;

      checksExtras.forEach((chk) => {
        if (chk.checked) {
          sumaExtras += Number(chk.value) || 0;
          cantidadExtrasActivos++;
        }
      });

      const recargoPersonas = cantidadPersonas > LIMITE_PERSONAS_BASE
        ? (cantidadPersonas - LIMITE_PERSONAS_BASE) * PRECIO_PERSONA_EXTRA
        : 0;

      const subtotal = precioBase + sumaExtras + recargoPersonas;
      let descuento = 0;

      if (subtotal >= 450) {
        descuento = subtotal * 0.10;
      } else if (subtotal >= 300) {
        descuento = 20;
      }

      const total = subtotal - descuento;

      if (outSubtotal) outSubtotal.textContent = `S/ ${subtotal.toFixed(2)}`;
      if (outDescuento) outDescuento.textContent = `- S/ ${descuento.toFixed(2)}`;
      outTotal.textContent = `S/ ${total.toFixed(2)}`;
      outTotal.setAttribute("data-ultimo-evento", origenEvento);

      if (outPromo) {
        if (descuento > 0) {
          outPromo.textContent = `Descuento aplicado (${cantidadExtrasActivos} extra(s), ${cantidadPersonas} persona(s)).`;
          outPromo.classList.add("promo-activa");
        } else {
          outPromo.textContent = "Supera S/ 300 en subtotal para obtener descuento.";
          outPromo.classList.remove("promo-activa");
        }
      }
    }

    selPaquete.addEventListener("change", () => calcularYMostrar("cambio-paquete"));
    if (inpPersonas) {
      inpPersonas.addEventListener("input", () => calcularYMostrar("cambio-personas"));
    }
    checksExtras.forEach((chk) => {
      chk.addEventListener("change", () => calcularYMostrar("cambio-extra"));
    });

    calcularYMostrar("carga-inicial");
  }

  // --- Módulo 2: Filtro de galería (portafolio.html) ---
  function inicializarFiltroPortafolio() {
    const botonesFiltro = document.querySelectorAll(".btn-filtro");
    const fotosGaleria = document.querySelectorAll(".item-galeria");
    const textoContador = document.querySelector("#contador-galeria");

    if (botonesFiltro.length === 0 || fotosGaleria.length === 0) return;

    function aplicarFiltro(categoria) {
      let visibles = 0;

      fotosGaleria.forEach((item) => {
        const categoriaItem = item.getAttribute("data-categoria");
        const coincide = categoria === "todos" || categoriaItem === categoria;

        if (coincide) {
          item.style.display = "block";
          item.setAttribute("aria-hidden", "false");
          visibles++;
        } else {
          item.style.display = "none";
          item.setAttribute("aria-hidden", "true");
        }
      });

      if (textoContador) {
        textoContador.textContent = `Mostrando ${visibles} fotografía(s) · Categoría: ${categoria}`;
        textoContador.setAttribute("data-filtro-activo", categoria);
      }
    }

    botonesFiltro.forEach((btn) => {
      btn.addEventListener("click", () => {
        botonesFiltro.forEach((b) => {
          b.classList.remove("activo-filtro");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("activo-filtro");
        btn.setAttribute("aria-pressed", "true");

        const categoriaSeleccionada = btn.getAttribute("data-filtro") || "todos";
        aplicarFiltro(categoriaSeleccionada);
      });
    });
  }

  // --- Módulo 3: Formularios de cita y llamada (agendar_sesion.html) ---
  function inicializarFormulariosAgenda() {
    const formCita = document.querySelector("#form-cita");
    const alertaCita = document.querySelector("#alerta-cita");

    if (formCita) {
      formCita.addEventListener("submit", (e) => {
        e.preventDefault();

        const cliente = document.querySelector("#nombre").value.trim();
        const correo = document.querySelector("#correo").value.trim();
        const telefono = document.querySelector("#telefono").value.trim();
        const paqueteCod = document.querySelector("#paquete").value;
        const fecha = document.querySelector("#fecha").value;
        const turnoSel = document.querySelector('input[name="turno"]:checked');

        if (cliente.length < 3 || !correo.includes("@") || telefono.length < 9 || !fecha) {
          actualizarEstadoMensaje(
            alertaCita,
            "Completa nombre (mín. 3 letras), correo válido, celular (9 dígitos) y fecha.",
            "error"
          );
          return;
        }

        const paqueteInfo = obtenerDatosPaquete(paqueteCod);
        const codigo = "LUM-" + String(Math.floor(1000 + Math.random() * 9000));
        const turno = turnoSel ? turnoSel.value : "Mañana (09:00 - 12:00)";

        const nuevaReserva = {
          codigo,
          cliente,
          correo,
          paquete: paqueteInfo.nombre,
          fecha,
          turno,
          total: Number(paqueteInfo.precio),
          estado: "Confirmada"
        };

        const listaActual = obtenerReservas();
        listaActual.push(nuevaReserva);
        guardarReservas(listaActual);

        actualizarEstadoMensaje(
          alertaCita,
          `Cita registrada. Código: ${codigo} | ${paqueteInfo.nombre} (S/ ${paqueteInfo.precio}) · ${fecha} · ${turno}.`,
          "ok"
        );
        formCita.reset();
      });
    }

    const formLlamada = document.querySelector("#form-llamada");
    const alertaLlamada = document.querySelector("#alerta-llamada");

    if (formLlamada) {
      formLlamada.addEventListener("submit", (e) => {
        e.preventDefault();
        const tel = document.querySelector("#tel-llamada").value.trim();
        const horario = document.querySelector("#franja-llamada").value;

        if (tel.length < 9) {
          actualizarEstadoMensaje(alertaLlamada, "Ingresa un número celular válido de 9 dígitos.", "error");
          return;
        }

        actualizarEstadoMensaje(
          alertaLlamada,
          `Llamada solicitada al ${tel} en el horario: ${horario}.`,
          "ok"
        );
        formLlamada.reset();
      });
    }
  }

  // --- Módulo 4: Tabla dinámica de cliente (cliente.html) ---
  function inicializarPortalCliente() {
    const tbody = document.querySelector("#cuerpo-tabla");
    const inpBuscar = document.querySelector("#buscar-cliente");
    const btnBuscar = document.querySelector("#btn-buscar");
    const btnLimpiar = document.querySelector("#btn-limpiar");

    if (!tbody) return;

    function pintarTabla(consulta = "") {
      const texto = String(consulta).trim().toLowerCase();
      const reservas = obtenerReservas();

      const filtradas = reservas.filter((r) =>
        r.codigo.toLowerCase().includes(texto) ||
        r.cliente.toLowerCase().includes(texto) ||
        r.correo.toLowerCase().includes(texto)
      );

      tbody.innerHTML = "";

      if (filtradas.length === 0) {
        const trVacio = document.createElement("tr");
        const tdVacio = document.createElement("td");
        tdVacio.setAttribute("colspan", "6");
        tdVacio.textContent = "No se encontraron reservas con ese criterio.";
        trVacio.appendChild(tdVacio);
        tbody.appendChild(trVacio);
        return;
      }

      filtradas.forEach((r) => {
        const tr = document.createElement("tr");
        tr.setAttribute("data-codigo-fila", r.codigo);
        tr.innerHTML = `
          <td><strong>${r.codigo}</strong></td>
          <td>${r.cliente}</td>
          <td>${r.paquete}</td>
          <td>${r.fecha} · ${r.turno}</td>
          <td>${r.estado}</td>
          <td>
            <button type="button" class="btn-mini btn-ok" data-accion="confirmar" data-cod="${r.codigo}">Confirmar</button>
            <button type="button" class="btn-mini btn-del" data-accion="eliminar" data-cod="${r.codigo}">Eliminar</button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    }

    function ejecutarAccionReserva(accion, codigo) {
      let lista = obtenerReservas();

      if (accion === "eliminar") {
        lista = lista.filter((item) => item.codigo !== codigo);
      } else if (accion === "confirmar") {
        lista = lista.map((item) =>
          item.codigo === codigo ? { ...item, estado: "Confirmada" } : item
        );
      }

      guardarReservas(lista);
      pintarTabla(inpBuscar ? inpBuscar.value : "");
    }

    pintarTabla("");

    if (btnBuscar && inpBuscar) {
      btnBuscar.addEventListener("click", () => pintarTabla(inpBuscar.value));
      inpBuscar.addEventListener("input", () => pintarTabla(inpBuscar.value));
    }

    if (btnLimpiar && inpBuscar) {
      btnLimpiar.addEventListener("click", () => {
        inpBuscar.value = "";
        pintarTabla("");
      });
    }

    tbody.addEventListener("click", (e) => {
      const cod = e.target.getAttribute("data-cod");
      const accion = e.target.getAttribute("data-accion");
      if (!cod || !accion) return;
      ejecutarAccionReserva(accion, cod);
    });
  }

  // Inicialización de módulos
  inicializarCotizador();
  inicializarFiltroPortafolio();
  inicializarFormulariosAgenda();
  inicializarPortalCliente();
});