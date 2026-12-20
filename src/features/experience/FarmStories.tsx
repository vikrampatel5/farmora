import { clsx } from 'clsx';
import { useEffect, useEffectEvent, useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { farmStories, type FarmStory } from '@/data/experience';
import { useT } from '@/i18n';
import { useLocalPreference } from '@/lib/useLocalPreference';

const STORY_MS = 5000;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** Instagram-style story circles with a tap-through viewer. */
export function FarmStories({ stories = farmStories }: { stories?: FarmStory[] }) {
  const { t, lang } = useT();
  const [seen, setSeen] = useLocalPreference<string[]>('farmora:stories-seen', []);
  const [index, setIndex] = useState<number | null>(null);

  const openAt = (i: number) => setIndex(i);
  const markSeen = (id: string) => {
    if (!seen.includes(id)) setSeen([...seen, id]);
  };

  return (
    <section aria-labelledby="stories-title" className="border-b border-line">
      <div className="container-page py-6">
        <h2 id="stories-title" className="text-xs font-bold tracking-[0.14em] text-leaf-700 uppercase">
          {t('stories.title')}
        </h2>
        <ul className="scrollbar-none -mx-4 mt-3 flex gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {stories.map((s, i) => (
            <li key={s.id} className="shrink-0">
              <button
                type="button"
                onClick={() => openAt(i)}
                className="group flex w-[76px] flex-col items-center gap-1.5 text-center"
              >
                <span
                  className={clsx(
                    'rounded-full p-[3px] transition group-hover:scale-105',
                    seen.includes(s.id)
                      ? 'bg-line'
                      : 'bg-[conic-gradient(from_200deg,#dba64b,#829b65,#1c412d,#dba64b)]',
                  )}
                >
                  <span className="block rounded-full bg-paper p-[2px]">
                    <Img
                      src={s.image}
                      alt=""
                      maxWidth={320}
                      sizes="64px"
                      className="size-16 rounded-full object-cover"
                    />
                  </span>
                </span>
                <span className="line-clamp-2 text-xs leading-tight font-semibold text-forest">
                  {s.title[lang]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <StoryViewer
        stories={stories}
        index={index}
        onIndex={setIndex}
        onSeen={markSeen}
        onClose={() => setIndex(null)}
      />
    </section>
  );
}

function StoryViewer({
  stories,
  index,
  onIndex,
  onSeen,
  onClose,
}: {
  stories: FarmStory[];
  index: number | null;
  onIndex: (i: number) => void;
  onSeen: (id: string) => void;
  onClose: () => void;
}) {
  const { t, lang } = useT();
  const [paused, setPaused] = useState(prefersReducedMotion);
  const story = index === null ? null : stories[index];

  const prev = () => index !== null && index > 0 && onIndex(index - 1);
  const next = () => {
    if (index === null) return;
    if (index < stories.length - 1) onIndex(index + 1);
    else onClose();
  };
  const advance = useEffectEvent(next);
  const markSeen = useEffectEvent((id: string) => onSeen(id));

  useEffect(() => {
    if (story) markSeen(story.id);
  }, [story]);
  useEffect(() => {
    if (index === null || paused) return;
    const timer = setTimeout(() => advance(), STORY_MS);
    return () => clearTimeout(timer);
  }, [index, paused]);

  return (
    <Dialog
      open={story !== null}
      onClose={onClose}
      title={story?.title[lang] ?? t('stories.title')}
      className="sm:max-w-md"
    >
      {story && (
        <div
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') next();
            if (e.key === 'ArrowLeft') prev();
          }}
        >
          <div className="flex gap-1" aria-hidden="true">
            {stories.map((s, i) => (
              <span key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                <span
                  key={`${index}-${paused}`}
                  className={clsx(
                    'block h-full origin-left bg-forest',
                    i < index!
                      ? 'scale-x-100'
                      : i > index!
                        ? 'scale-x-0'
                        : paused
                          ? 'scale-x-50'
                          : 'animate-progress',
                  )}
                  style={i === index && !paused ? { animationDuration: `${STORY_MS}ms` } : undefined}
                />
              </span>
            ))}
          </div>
          <div className="relative mt-3 overflow-hidden rounded-2xl bg-cream">
            {story.video ? (
              <video
                src={story.video}
                poster={story.image}
                autoPlay={!paused}
                muted
                playsInline
                loop
                className="aspect-[4/5] w-full object-cover"
              />
            ) : (
              <Img
                key={story.id}
                src={story.image}
                alt=""
                maxWidth={960}
                sizes="(min-width: 640px) 420px, 100vw"
                className="aspect-[4/5] w-full animate-fade-up object-cover"
              />
            )}
            <button
              type="button"
              onClick={prev}
              disabled={index === 0}
              aria-label={t('stories.prev')}
              className="absolute inset-y-0 left-0 w-1/3 disabled:cursor-default"
            />
            <button
              type="button"
              onClick={next}
              aria-label={t('stories.next')}
              className="absolute inset-y-0 right-0 w-1/3"
            />
          </div>
          <p className="mt-3 text-[1.05rem] leading-relaxed text-ink" aria-live="polite">
            {story.caption[lang]}
          </p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold text-forest hover:border-leaf"
            >
              <Icon name={paused ? 'play' : 'pause'} size={16} />
              {paused ? t('stories.play') : t('stories.pause')}
            </button>
            <span className="text-sm text-muted tabular-nums">
              {index! + 1} / {stories.length}
            </span>
          </div>
          <p className="mt-3 text-xs text-muted">{t('stories.sample')}</p>
        </div>
      )}
    </Dialog>
  );
}
