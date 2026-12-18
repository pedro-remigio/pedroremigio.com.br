/**
 * Adaptador · Moldura da página: tela de entrada, capa, topo grudado, contatos e compartilhar
 */

import { byId } from "./dom.js";

const CURTAIN_FALLBACK_MS = 1600;
const HEADER_SHADOW_AFTER_PX = 220;

/** A tela de entrada sempre some, mesmo se a animação não rodar. */
export const dismissCurtain = () => {
  const curtain = byId("curtain");
  if (!curtain) return;
  const drop = () => { if (curtain.parentNode) curtain.remove(); };
  curtain.addEventListener("animationend", event => { if (event.animationName === "curup") drop(); });
  setTimeout(drop, CURTAIN_FALLBACK_MS);
};

export const loadCustomCover = coverUrl => {
  if (!coverUrl) return;
  const image = new Image();
  image.alt = "";
  image.decoding = "async";
  image.onload = () => byId("cover").appendChild(image);
  image.src = coverUrl;
};

/** As abas grudam logo abaixo do topo, mesmo quando a letra grande deixa o topo mais alto. */
export const trackHeaderHeight = () => {
  if (!("ResizeObserver" in window)) return;
  new ResizeObserver(entries => {
    const entry = entries[0];
    const height = entry.borderBoxSize && entry.borderBoxSize[0] ? entry.borderBoxSize[0].blockSize : entry.contentRect.height;
    document.documentElement.style.setProperty("--th", `${Math.round(height)}px`);
  }).observe(byId("top"));
};

export const trackScroll = () => {
  let frame = 0;
  addEventListener("scroll", () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      byId("top").classList.toggle("sc", scrollY > HEADER_SHADOW_AFTER_PX);
    });
  }, { passive: true });
};

export const createSharer = ({ profile, localizer, toast }) => async () => {
  const data = { title: profile.name, text: `${profile.name} · ${localizer.text("topSub")}`, url: profile.site };
  if (navigator.share) {
    try { await navigator.share(data); } catch (error) { /* a pessoa cancelou */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(profile.site);
    toast.show(localizer.text("tCopied"));
  } catch (error) {
    toast.show(profile.site);
  }
};

export const bindContactLinks = ({ phone, localizer, toast }) => {
  const announceNumber = () => toast.show(localizer.text("tWa"), phone.display(), 7000);
  for (const id of ["waTop", "fab"]) {
    const link = byId(id);
    link.href = phone.whatsappUrl();
    link.addEventListener("click", announceNumber);
  }
};

export const bindFeedActions = ({ phone, profile, localizer, toast, share }) => {
  byId("feed").addEventListener("click", event => {
    const target = event.target.closest("#wa,#em,.lk,.sh");
    if (!target) return;
    if (target.id === "wa") return toast.show(localizer.text("tWa"), phone.display(), 7000);
    if (target.id === "em") return toast.show(localizer.text("tEm"), profile.email, 7000);
    if (target.classList.contains("sh")) return share();
    const liked = target.classList.toggle("on");
    target.setAttribute("aria-pressed", liked);
    target.querySelector("use").setAttribute("href", liked ? "#i-heart" : "#i-heart-r");
  });
};
