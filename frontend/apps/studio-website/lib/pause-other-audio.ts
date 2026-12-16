/** Pauses every recording on the page but this one, so two never play over each other. */
export function pauseOtherAudio(playing: HTMLAudioElement): void {
  document.querySelectorAll('audio').forEach((audio) => {
    if (audio !== playing) audio.pause()
  })
}
