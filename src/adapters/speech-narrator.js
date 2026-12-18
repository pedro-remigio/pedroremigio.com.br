/**
 * Adaptador · Leitor de voz (porta Narrator: isSupported, speak, stop, isSpeaking)
 * Usa a Web Speech API do próprio navegador. Nada sai do aparelho da pessoa.
 */

export const createSpeechNarrator = () => {
  const isSupported = () => "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  return {
    isSupported,
    isSpeaking: () => isSupported() && speechSynthesis.speaking,
    stop: () => { if (isSupported()) speechSynthesis.cancel(); },
    speak(text, languageTag, onEnd) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = languageTag;
      utterance.rate = 0.95;
      const prefix = languageTag.toLowerCase().slice(0, 2);
      const voice = speechSynthesis.getVoices().find(candidate => candidate.lang && candidate.lang.toLowerCase().startsWith(prefix));
      if (voice) utterance.voice = voice;
      utterance.onend = utterance.onerror = onEnd;
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    },
  };
};
