const config = window.expansionConfig;
const buttons = [...document.querySelectorAll("[data-cta]")];
const openLabels = buttons.map(button => button.textContent);
const deadline = document.querySelector("#deadline");
const clock = document.querySelector(".clock");
const closingCopy = document.querySelector("#closing-copy");
const initialClosingCopy = closingCopy.textContent;
const cutoff = Date.parse(config.cierre);
const params = new URLSearchParams(location.search);
const editing = params.get("edicion") === "1";
const simulatedTime = editing && params.has("ahora") ? Date.parse(params.get("ahora")) : NaN;

function whatsappLink(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && ["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(url.hostname)) {
      if (config.whatsapp && (url.hostname === "wa.me" ? /^\/\d+\/?$/.test(url.pathname) : /^\d+$/.test(url.searchParams.get("phone") || ""))) return url;
    }
  } catch {
    return null;
  }
  return null;
}

const whatsapp = whatsappLink(config.whatsapp);
document.querySelector("#edit-note").hidden = !editing || Boolean(whatsapp);

const courseStrip = document.querySelector(".course-strip");
for (const item of courseStrip.querySelectorAll("[data-course-info]")) {
  const value = config[item.dataset.courseInfo];
  if (!value) continue;
  item.querySelector("span").textContent = value;
  item.hidden = false;
}

const details = document.querySelector("#details");
const fields = {precio:"Inversión",inicio:"Fechas",horario:"Horario diario",duracion:"Duración",modalidad:"Modalidad"};
for (const [key, label] of Object.entries(fields)) {
  if (!config[key]) continue;
  const group = document.createElement("div");
  group.className = "offer-" + key;
  const term = document.createElement("dt");
  const description = document.createElement("dd");
  term.textContent = label;
  description.textContent = config[key];
  group.append(term, description);
  details.append(group);
}
details.hidden = !details.childElementCount;

const bogotaDate = new Intl.DateTimeFormat("es-CO", {day:"numeric",month:"long",timeZone:"America/Bogota"});
let previousState;

function refresh() {
  const now = Number.isFinite(simulatedTime) ? simulatedTime : Date.now();
  const remaining = Math.max(0, Math.ceil((cutoff - now) / 1000));
  const closed = remaining === 0;
  if (closed !== previousState) {
    const message = closed
      ? "Hola, Tiby. Quiero saber cuándo abre la próxima edición de Crea tu curso con IA"
      : "Hola, Tiby. Vi Expansión 2027 y quiero conocer los detalles de Crea tu curso con IA";
    deadline.textContent = closed
      ? "Las inscripciones de esta edición han cerrado"
      : "Inscripciones abiertas hasta el " + bogotaDate.format(cutoff - 1);
    clock.hidden = closed;
    closingCopy.textContent = closed
      ? "Escríbeme por WhatsApp para consultar cuándo abre la próxima edición de «Crea tu curso con IA»."
      : initialClosingCopy;
    buttons.forEach((button,index) => {
      button.textContent = closed ? "Consultar próxima edición" : openLabels[index];
      if (!whatsapp) {
        button.setAttribute("role","link");
        button.setAttribute("aria-disabled","true");
        return;
      }
      whatsapp.searchParams.set("text",message);
      button.href = whatsapp.toString();
      button.target = "_blank";
      button.rel = "noopener noreferrer";
    });
    previousState = closed;
  }
  if (closed) return;
  const units = {days:Math.floor(remaining / 86400),hours:Math.floor(remaining / 3600) % 24,minutes:Math.floor(remaining / 60) % 60,seconds:remaining % 60};
  for (const [name,value] of Object.entries(units)) {
    document.querySelector('[data-unit="' + name + '"]').textContent = String(value).padStart(2,"0");
  }
}
refresh();
if (!Number.isFinite(simulatedTime)) setInterval(refresh,1000);

const pricingExample = document.querySelector(".example");
if (pricingExample && "IntersectionObserver" in window && window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
  const exampleObserver = new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting || entry.intersectionRatio < 0.2) return;
    pricingExample.classList.add("is-entering");
    observer.disconnect();
  }, { threshold: 0.2 });
  exampleObserver.observe(pricingExample);
}

const stripItems = courseStrip.querySelector(".course-strip-items");
const stripCopy = stripItems.cloneNode(true);
stripCopy.classList.add("course-strip-copy");
stripCopy.setAttribute("aria-hidden", "true");
stripItems.after(stripCopy);

courseStrip.classList.add("is-moving");

const carousel = document.querySelector(".deliverables");
const carouselActions = document.querySelector(".carousel-actions");
const [previousSlide, nextSlide] = carouselActions.querySelectorAll("button");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function updateCarouselActions() {
  const current = carousel.scrollLeft;
  const end = carousel.scrollWidth - carousel.clientWidth;
  previousSlide.disabled = current <= 1;
  nextSlide.disabled = current >= end - 1;
}

for (const control of [previousSlide, nextSlide]) {
  control.addEventListener("click", () => {
    const [first, second] = carousel.children;
    const cardStep = second.offsetLeft - first.offsetLeft;
    carousel.scrollBy({
      left: Number(control.dataset.slide) * cardStep,
      behavior: reducedMotion.matches ? "instant" : "smooth"
    });
  });
}

carouselActions.hidden = false;
carousel.addEventListener("scroll", updateCarouselActions, { passive: true });
window.addEventListener("resize", updateCarouselActions);
updateCarouselActions();
