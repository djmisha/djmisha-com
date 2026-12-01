const WEDDING_VIDEO_SRC =
  'https://www.grooverooster.com/images/djmisha/wedding-dj.mp4';
const mobileQuery = window.matchMedia('(max-width: 768px)');

function attachWeddingVideo(container) {
  if (container.querySelector('video')) return;

  const video = document.createElement('video');
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.loop = true;
  video.poster = '/images/dj-service-wedding.jpg';
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');

  const source = document.createElement('source');
  source.src = WEDDING_VIDEO_SRC;
  source.type = 'video/mp4';
  video.append(source);
  container.replaceChildren(video);
  document.querySelector('.wedding-dj-image')?.remove();
  video.play()?.catch(() => {});
}

function initWeddingVideo() {
  const container = document.querySelector('.wedding-dj-video');
  if (!container) return;

  if (typeof IntersectionObserver !== 'function') {
    if (mobileQuery.matches) attachWeddingVideo(container);
    return;
  }

  let isNear = false;
  let observer;
  const attachIfEligible = () => {
    if (!mobileQuery.matches || !isNear) return;
    observer.disconnect();
    mobileQuery.removeEventListener('change', onMediaChange);
    attachWeddingVideo(container);
  };
  const onMediaChange = () => attachIfEligible();

  observer = new IntersectionObserver(
    (entries) => {
      isNear = entries.some((entry) => entry.isIntersecting);
      attachIfEligible();
    },
    { rootMargin: '100% 0px' },
  );
  mobileQuery.addEventListener('change', onMediaChange);
  observer.observe(container);
}

initWeddingVideo();
