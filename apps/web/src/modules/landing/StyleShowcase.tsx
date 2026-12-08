import { useState, type ComponentPropsWithoutRef } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { track } from '@/shared/analytics/analytics';
import { writeLandingHandoff } from './handoff';
import { SITE, STYLES } from './landing.content';
import {
  SHOWCASE_IMAGES,
  SHOWCASE_PRESETS,
  SHOWCASE_VIEW,
  type ShowcasePresetId,
} from './landing-maps.data';
import { landingTokens as t } from './landing.tokens';
import {
  Arrow,
  Container,
  Kicker,
  Lede,
  PrimaryButton,
  ROOMY,
  Section,
  SectionHead,
  SectionTitle,
  VisuallyHidden,
} from './landing.ui';

const Stage = styled.figure`
  position: relative;
  margin: 0;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border: 1px solid ${t.lineStrong};
  background: ${t.bgElevated};
  /* Keep the styles slide inside one viewport on roomy desktops. */
  @media ${ROOMY} {
    aspect-ratio: auto;
    height: min(32vh, 280px);
  }
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: opacity 500ms ease;
    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }
`;

const NameTag = styled.figcaption`
  position: absolute;
  left: 0;
  bottom: 0;
  padding: 10px 16px;
  background: ${t.glass};
  backdrop-filter: blur(8px);
  border-top: 1px solid ${t.lineStrong};
  border-right: 1px solid ${t.lineStrong};
  font: 700 13px ${t.fontMono};
  letter-spacing: 0.14em;
  text-transform: uppercase;
`;

const Thumbs = styled.ul`
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
  @media ${ROOMY} {
    margin-top: 8px;
    gap: 6px;
  }
  @media (max-width: 520px) {
    gap: 4px;
  }
`;

const Thumb = styled.button<{ $active: boolean }>`
  position: relative;
  display: block;
  width: 100%;
  min-height: 44px;
  padding: 0;
  border: 2px solid ${({ $active }) => ($active ? t.accent : 'transparent')};
  outline-offset: 2px;
  background: ${t.bgElevated};
  cursor: pointer;
  opacity: ${({ $active }) => ($active ? 1 : 0.85)};
  transition:
    opacity 140ms ease,
    border-color 140ms ease;
  &:hover {
    opacity: 1;
  }
  img {
    display: block;
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    @media (max-width: 520px) {
      /* The height attribute would otherwise keep these as tall strips. */
      height: auto;
      aspect-ratio: 1 / 1;
    }
  }
  span {
    display: block;
    padding: 8px 4px;
    color: ${({ $active }) => ($active ? t.text : t.textSecondary)};
    font: 500 11px ${t.fontMono};
    letter-spacing: 0.1em;
    text-transform: uppercase;
    @media (max-width: 520px) {
      padding: 6px 2px;
      font-size: 9px;
      letter-spacing: 0.06em;
    }
  }
`;

const Foot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px 32px;
  margin-top: 24px;
  @media ${ROOMY} {
    margin-top: 14px;
    gap: 12px 24px;
  }
  p {
    max-width: 70ch;
    margin: 0;
    color: ${t.textMuted};
    font-size: 13px;
    line-height: 1.6;
  }
`;

export function StyleShowcase(props: ComponentPropsWithoutRef<'section'>) {
  const navigate = useNavigate();
  const [active, setActive] = useState<ShowcasePresetId>('dark');
  // Pictures are fetched when first chosen, then stay mounted so switching back is instant.
  const [loaded, setLoaded] = useState<ReadonlySet<ShowcasePresetId>>(new Set(['dark']));
  const current = SHOWCASE_PRESETS.find((p) => p.id === active)!;

  const choose = (id: ShowcasePresetId) => {
    setActive(id);
    setLoaded((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
    track('style_preview_selected', { style: id });
  };

  const customize = () => {
    track('customize_cta_clicked', { style: active });
    try {
      writeLandingHandoff({ presetId: active });
    } catch {
      // storage unavailable: the editor simply opens with its default style
    }
    navigate(SITE.editorPath);
  };

  return (
    <Section id="map-styles" aria-labelledby="styles-title" {...props}>
      <Container>
        <SectionHead>
          <Kicker>{STYLES.kicker}</Kicker>
          <SectionTitle id="styles-title">
            {STYLES.headline} <em>{STYLES.headlineAccent}</em>
          </SectionTitle>
          <Lede>{STYLES.lede}</Lede>
        </SectionHead>
        <Stage>
          {SHOWCASE_PRESETS.filter((p) => loaded.has(p.id)).map((p) => (
            <img
              key={p.id}
              src={SHOWCASE_IMAGES[p.id].full}
              width={SHOWCASE_VIEW.width}
              height={SHOWCASE_VIEW.height}
              alt={p.id === active ? `${p.name} map style: ${STYLES.caption}` : ''}
              aria-hidden={p.id === active ? undefined : true}
              loading={p.id === 'dark' ? 'lazy' : 'eager'}
              decoding="async"
              style={{ opacity: p.id === active ? 1 : 0 }}
            />
          ))}
          <NameTag aria-live="polite">
            <VisuallyHidden>Selected style: </VisuallyHidden>
            {current.name}
          </NameTag>
        </Stage>
        <Thumbs aria-label="Choose a map style">
          {SHOWCASE_PRESETS.map((p) => (
            <li key={p.id}>
              <Thumb type="button" $active={p.id === active} aria-pressed={p.id === active} onClick={() => choose(p.id)}>
                <img src={SHOWCASE_IMAGES[p.id].thumb} width={320} height={180} alt="" loading="lazy" decoding="async" />
                <span>{p.name}</span>
              </Thumb>
            </li>
          ))}
        </Thumbs>
        <Foot>
          <p>
            {STYLES.caption} {STYLES.note}
          </p>
          <PrimaryButton
            type="button"
            onClick={customize}
            aria-label={`${STYLES.cta}: open the editor with the ${current.name} style`}
          >
            {STYLES.cta} <Arrow aria-hidden>→</Arrow>
          </PrimaryButton>
        </Foot>
      </Container>
    </Section>
  );
}
