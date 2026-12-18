/**
 * Adaptador de saída · Templates do feed
 * Funções puras: recebem conteúdo + dicionário do idioma e devolvem HTML.
 * Todo texto passa por escapeHtml (OWASP A05). Nada aqui toca no DOM.
 */

import { escapeHtml } from "../domain/text.js";

const icon = name => `<svg class="fi" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const namedIcon = name => `<svg class="fi fi-${name}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const BADGE = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#badge"/></svg>';

const avatarOpening = () => `<img class="pa" src="avatar-sm.webp" alt="" width="44" height="44" loading="lazy" decoding="async"><div>`;

const authorLine = profile =>
  `<div class="ph"><strong>${escapeHtml(profile.name)}</strong>${BADGE}<span class="h">@${escapeHtml(profile.handle)}</span></div>`;

const postActions = dictionary =>
  `<div class="pact"><button class="lk" type="button" data-ka="like" aria-label="${escapeHtml(dictionary.like)}" aria-pressed="false">${namedIcon("heart-r")}</button><button class="sh" type="button" data-ka="sharePost" aria-label="${escapeHtml(dictionary.sharePost)}">${namedIcon("arrow-up-from-bracket")}</button></div>`;

const browserWindow = (address, icons) =>
  `<div class="win" aria-hidden="true"><div class="dots"><i></i><i></i><i></i></div><div class="url">${escapeHtml(address)}</div><div class="art">${icons.map((name, index) => `<span class="${index === 1 ? "hot" : ""}">${icon(name)}</span>`).join("")}</div></div>`;

const tagList = tags => `<ul class="tags">${tags.map((tag, index) => `<li class="${index ? "" : "k"}">${escapeHtml(tag)}</li>`).join("")}</ul>`;

const pinnedLabel = dictionary =>
  `<div class="pin">${namedIcon("thumbtack")}<span data-k="pinned">${escapeHtml(dictionary.pinned)}</span></div>`;

/** Um template por tipo de post (kind). Para criar um post novo, adicione um tipo aqui e no profile.json. */
const POST_BODIES = {
  contact: ({ profile, phone, dictionary }) => `
      <div class="ptx"><h2>${escapeHtml(dictionary.p1T)}</h2>${escapeHtml(dictionary.p1)}</div>
      <div class="cb">
        <a class="btn red" id="wa" href="${escapeHtml(phone.whatsappUrl())}" target="_blank" rel="noopener">${namedIcon("whatsapp")} WhatsApp</a>
        <a class="btn" id="em" href="mailto:${escapeHtml(profile.email)}">${namedIcon("envelope")} ${escapeHtml(dictionary.email)}</a>
      </div>`,

  github: ({ profile, dictionary }) => `
      <div class="ptx">${escapeHtml(dictionary.pGh)}</div>
      <a class="card gh" href="${escapeHtml(profile.github.url)}" target="_blank" rel="noopener">
        <span class="gi">${namedIcon("github")}</span>
        <span><strong>GitHub</strong><span class="s">${escapeHtml(profile.github.label)} · ${escapeHtml(dictionary.ghSub)}</span></span>
        <span class="go">${escapeHtml(dictionary.ghGo)} →</span>
      </a>`,

  project: ({ profile, phone, dictionary, post }) => {
    const project = profile.projects.find(candidate => candidate.id === post.project);
    const onRequest = Boolean(project.onRequest);
    const href = onRequest ? phone.whatsappUrl(dictionary[project.messageKey]) : project.url;
    const caption = onRequest ? dictionary.demo : project.host;
    const trailingIcon = onRequest ? namedIcon("whatsapp") : namedIcon("arrow-up-right-from-square");
    return `
      <div class="ptx">${escapeHtml(dictionary[project.textKey])}</div>
      <a class="card" href="${escapeHtml(href)}" target="_blank" rel="noopener">
        ${browserWindow(caption, project.icons)}
        <div class="cbd"><small>${escapeHtml(caption)}</small><strong><span class="ul">${escapeHtml(dictionary[project.titleKey])}</span>${trailingIcon}</strong>
        ${tagList(dictionary[project.tagsKey])}</div>
      </a>`;
  },

  stack: ({ profile, dictionary }) => `
      <div class="ptx">${escapeHtml(dictionary.pStack)}</div>
      <ul class="chips">${profile.stack.map((technology, index) => `<li style="animation-delay:${0.05 * index}s">${escapeHtml(technology)}</li>`).join("")}</ul>`,

  social: ({ profile, dictionary }) => `
      <div class="ptx">${escapeHtml(dictionary.pSoc)}</div>
      <div class="wtf">${profile.social.map(network => `
        <a class="wr" href="${escapeHtml(network.url)}" target="_blank" rel="noopener">
          <span class="ic">${icon(network.icon)}</span>
          <span><strong><span class="ul">${escapeHtml(network.title)}</span></strong><span class="s">${escapeHtml(network.subtitle ?? dictionary[network.subtitleKey])}</span><span class="sr"> (${escapeHtml(dictionary.newTab)})</span></span>
          <span class="fb">${escapeHtml(dictionary.follow)}</span>
        </a>`).join("")}</div>`,

  playlist: ({ profile, dictionary }) => `
      <div class="ptx" data-k="pSp">${escapeHtml(dictionary.pSp)}</div>
      <div class="frame" id="spframe"><div class="fbk" data-k="spFb">${escapeHtml(dictionary.spFb)}</div><div id="spembed"></div></div>
      <a class="btn spl" href="${escapeHtml(profile.playlist.url)}" target="_blank" rel="noopener">${namedIcon("spotify")} <span data-k="openSp">${escapeHtml(dictionary.openSp)}</span></a>`,
};

export const postInnerHtml = context => {
  const { post, profile, dictionary } = context;
  const pin = post.pinned ? pinnedLabel(dictionary) : "";
  return `${pin}${avatarOpening()}${authorLine(profile)}${POST_BODIES[post.kind](context)}${postActions(dictionary)}</div>`;
};

export const postArticleHtml = (context, index, visible) => {
  const extraClass = context.post.wideScreenHidden ? "stk" : "";
  return `<article class="post ${extraClass}" data-i="${index}"${visible ? "" : " hidden"}>${postInnerHtml(context)}</article>`;
};

export const trendsHtml = (stack, dictionary) => stack.slice(0, 5)
  .map((technology, index) => `<span class="tr"><small>${index + 1} · ${escapeHtml(dictionary.trS)}</small><strong>#${escapeHtml(technology.replace(/\W/g, ""))}</strong></span>`)
  .join("");

export const tourTipHtml = ({ dictionary, messageKey, position, stepCount, isLastStep }) => {
  const skip = isLastStep ? "" : `<button type="button" class="coach-skip">${escapeHtml(dictionary.tourSkip)}</button>`;
  const nextLabel = isLastStep ? dictionary.tourDone : dictionary.tourNext;
  return `<p>${escapeHtml(dictionary[messageKey])}</p><div class="coach-ft"><span>${position + 1} ${escapeHtml(dictionary.tourOf)} ${stepCount}</span>${skip}<button type="button" class="coach-next">${escapeHtml(nextLabel)}</button></div>`;
};
