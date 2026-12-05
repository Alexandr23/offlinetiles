import { geometryBounds } from '@map-exporter/contracts';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import styled from 'styled-components';
import { useMapStore } from '@/modules/map/map.store';
import { Input } from '@/shared/components/Input';
import { IconClear, IconSearch } from '@/shared/components/Icons';
import { mobile } from '@/shared/styles/responsive';
import { fitPadding, isMobileViewport } from '@/shared/utils/viewport';
import { getCachedCountries, loadCountries, searchCountries, type CountryRecord } from './countries';
import { useDrawingStore } from './drawing.store';

const Root = styled.div`
  position: relative;
  width: 100%;
`;

/** The field, plus whatever the caller puts next to it. The result list spans both. */
const Bar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const Field = styled.div<{ $clearable: boolean; $named: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  > svg {
    position: absolute;
    left: 8px;
    color: var(--color-text-muted);
    pointer-events: none;
    z-index: 1;
  }
  input {
    padding-left: 28px;
  }
  ${mobile} {
    > svg {
      left: 14px;
      width: 18px;
      height: 18px;
    }
    input {
      height: 44px;
      padding-left: 42px;
      padding-right: ${({ $clearable }) => ($clearable ? 44 : 12)}px;
      border-radius: 12px;
      border-color: transparent;
      background: rgba(255, 255, 255, 0.06);
      text-overflow: ellipsis;
      /* A drawn shape has no text to show, so its name stands in as the field's value. */
      &::placeholder {
        color: ${({ $named }) => ($named ? 'var(--color-text-primary)' : 'var(--color-text-muted)')};
      }
      &:hover:not(:disabled) {
        border-color: transparent;
        background: rgba(255, 255, 255, 0.08);
      }
      &:focus {
        border-color: transparent;
        box-shadow: none;
        background: rgba(255, 255, 255, 0.1);
        &::placeholder {
          color: var(--color-text-muted);
        }
      }
    }
  }
`;

const Clear = styled.button`
  position: absolute;
  right: 2px;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  color: var(--color-text-muted);
  svg {
    width: 18px;
    height: 18px;
  }
`;

const Menu = styled.ul`
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  margin: 0;
  padding: 4px;
  list-style: none;
  background: var(--color-surface3);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  z-index: var(--z-dropdown);
  max-height: 240px;
  overflow-y: auto;
  animation: me-slide-down var(--duration-fast) var(--easing-standard);
  /* Mobile: the list is part of the sheet's flow, so the sheet grows to show it instead of
     clipping it inside its scroll area. The fixed height (four rows) keeps the field from
     jumping as the number of matches changes. */
  ${mobile} {
    position: static;
    margin-top: 8px;
    padding: 0;
    height: 176px;
    max-height: none;
    background: none;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    animation: none;
    overscroll-behavior: contain;
  }
`;

const Item = styled.li<{ $active: boolean }>`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  background: ${({ $active }) => ($active ? 'var(--color-surface-hover)' : 'transparent')};
  color: var(--color-text-primary);
  font-size: var(--font-size-md);
  small {
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    color: var(--color-text-muted);
  }
  &:hover {
    background: var(--color-surface-hover);
  }
  ${mobile} {
    align-items: center;
    height: 44px;
    padding: 0 14px;
    border-radius: 12px;
    font-size: 15px;
    background: ${({ $active }) => ($active ? 'rgba(255, 255, 255, 0.06)' : 'transparent')};
    small {
      font-size: 12px;
    }
    &:hover {
      background: rgba(255, 255, 255, 0.06);
    }
  }
`;

const Status = styled.div`
  padding: 8px;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  ${mobile} {
    padding: 12px 14px;
  }
`;

export interface CountrySearchProps {
  /** Shows a clear button in the field that drops the current selection. */
  clearable?: boolean;
  /** Name of the current selection when it is not a country ("Rectangle", "Polygon"). */
  selectionName?: string | null;
  /** Controls rendered to the right of the field. */
  trailing?: ReactNode;
}

export function CountrySearch({ clearable = false, selectionName = null, trailing }: CountrySearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  // Seed from the module cache so remounting (Area ↔ Style on mobile) never flashes a
  // stuck "Loading…" state after the first successful fetch.
  const [countries, setCountries] = useState<CountryRecord[] | null>(() => getCachedCountries());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  const loadSelection = useDrawingStore((s) => s.loadSelection);
  const clearSelection = useDrawingStore((s) => s.clear);
  const selection = useDrawingStore((s) => s.selection);
  const selectionLabel = useDrawingStore((s) => s.selectionLabel);
  const named = selectionLabel ?? selectionName;
  const showClear = clearable && !!selection && !open;

  // The text in the field stands for the selected country. Once the selection is something
  // else (a drawn shape, a duplicated job, nothing), a leftover country name would be wrong.
  useEffect(() => {
    setQuery((q) => (selectionLabel && q === selectionLabel ? q : open ? q : ''));
    // Only selection changes matter here; typing must not be reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection, selectionLabel]);

  useEffect(() => {
    if (!open) {
      setLoading(false);
      return;
    }
    // Warm cache (common after Area → Style → Area remount): hydrate sync, no spinner.
    const cached = getCachedCountries();
    if (cached) {
      if (!countries) setCountries(cached);
      setLoading(false);
      return;
    }
    if (countries) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    loadCountries()
      .then((list) => {
        if (!cancelled) setCountries(list);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load countries');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      setLoading(false);
    };
  }, [open, countries]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const results = useMemo(() => (countries ? searchCountries(countries, query, 10) : []), [countries, query]);

  useEffect(() => {
    setActive(0);
  }, [query, results.length]);

  const selectCountry = (country: CountryRecord) => {
    loadSelection({ geometry: country.geometry }, 'country', country.name);
    setQuery(country.name);
    setOpen(false);
    // Dismiss the on-screen keyboard so the map and sheet are visible again.
    if (isMobileViewport() && document.activeElement instanceof HTMLElement) document.activeElement.blur();
    // Fit on the next frame: by then the result list is gone and the mobile sheet is back at its
    // resting height, so the padding matches what actually covers the map.
    requestAnimationFrame(() => {
      // No low maxZoom cap — small countries (Vatican, Monaco, …) need Z12–14 to fill the view.
      useMapStore
        .getState()
        .map?.fitBounds(geometryBounds(country.geometry), { padding: fitPadding(80), duration: 600, maxZoom: 16 });
    });
  };

  const onClear = () => {
    clearSelection();
    setQuery('');
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && open && results[active]) {
      e.preventDefault();
      selectCountry(results[active]!);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <Root ref={root}>
      <Bar>
        <Field $clearable={showClear} $named={!!named && !query}>
          <IconSearch size={14} />
          <Input
            value={query}
            placeholder={named || 'Search country…'}
            aria-label="Search country"
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={open}
            role="combobox"
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
          />
          {showClear && (
            <Clear type="button" aria-label="Clear selection" onClick={onClear}>
              <IconClear />
            </Clear>
          )}
        </Field>
        {trailing}
      </Bar>
      {open && (
        <Menu id={listId} role="listbox">
          {loading && <Status>Loading countries…</Status>}
          {error && <Status>{error}</Status>}
          {!loading && !error && results.length === 0 && <Status>No countries match</Status>}
          {!loading &&
            !error &&
            results.map((country, i) => (
              <Item
                key={country.id}
                role="option"
                aria-selected={i === active}
                $active={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectCountry(country)}
              >
                <span>{country.name}</span>
                <small>{country.id}</small>
              </Item>
            ))}
        </Menu>
      )}
    </Root>
  );
}
