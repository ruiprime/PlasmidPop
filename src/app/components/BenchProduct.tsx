import type { TFunction } from 'i18next';
import { useContext, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import {
  type CutSite,
  DEFAULT_GEL,
  type DigestProfile,
  type GelOptions,
  type SeqDocument,
  type WrongClone,
  activeEnzymes,
  compareCheckAll,
  compareDiagnostic,
  cuttableSites,
  emptyVectorClone,
  enzymeProfile,
  findCutSites,
  gelProfile,
  getEnzyme,
  laneContrast,
  wrongLanes,
} from '@/core';

import { useGelOptions } from '../state/useGel';
import { BenchProductSlot } from './benchProductSlot';
import { DiffMap } from './DiffMap';
import { Gel } from './Gel';
import { bandSizes } from './gelText';
import { ProtocolDialog } from './ProtocolDialog';
import { type Ingredient } from './tube';

/** Past this many cuts an enzyme's lane is a smear, not a check. */
const MAX_CHECK_CUTS = 6;

/** A wrong clone's lane cut with the check enzyme (item 132). */
interface WrongLaneProfile {
  readonly clone: WrongClone;
  readonly profile: DigestProfile;
  /** Whether a gel tells this lane from the product's. */
  readonly apart: boolean;
}

interface CheckEnzyme {
  readonly name: string;
  readonly profile: DigestProfile;
  /** Where it cuts, for the map to mark. */
  readonly sites: readonly CutSite[];
  /** Each wrong clone cut with it, in the gel's order (#78, item 132). */
  readonly wrong: readonly WrongLaneProfile[];
}

const NO_SITES: readonly CutSite[] = [];
const NO_PARTS: readonly Ingredient[] = [];

/** The empty vector alone: what a one-pot assembly can give besides its product. */
function emptyOnly(vector: Ingredient): readonly WrongClone[] {
  return emptyVectorClone(vector.fragment ?? vector.document);
}

/**
 * Every enzyme in the set in use that cuts `doc`, with its sites, leaving
 * out the ones its own methylation would block, as the digest leaves them.
 */
function sitesByEnzyme(doc: SeqDocument): Map<string, CutSite[]> {
  const text = doc.sequence.toString();
  const sites = cuttableSites(
    text,
    doc.topology,
    doc.methylation,
    findCutSites(text, doc.topology, activeEnzymes()),
    (name) => getEnzyme(name)?.site.length ?? 0,
  );
  const byEnzyme = new Map<string, CutSite[]>();
  for (const s of sites) byEnzyme.set(s.enzyme, [...(byEnzyme.get(s.enzyme) ?? []), s]);
  return byEnzyme;
}

/**
 * The enzymes worth checking the product with, best first: each one that
 * cuts it at least once and at most `MAX_CHECK_CUTS` times. With wrong
 * clones to compare with, they are ordered by how well the product's lane
 * differs from every wrong one (`compareCheckAll`), since what a miniprep
 * screen asks is whether a colony took the insert, and took it once and
 * the right way round; without any, by how well the product's lane reads
 * alone, as the Enzymes tab's band separation sort orders them. An enzyme
 * that does not cut a wrong circle leaves it uncut, which does not run at
 * its size, so its lane is empty and tells nothing apart.
 */
function checkEnzymes(
  product: SeqDocument,
  wrong: readonly WrongClone[],
  gel: GelOptions,
): CheckEnzyme[] {
  const { resolution } = { ...DEFAULT_GEL, ...gel };
  const wrongSites = wrong.map((clone) => ({ clone, sites: sitesByEnzyme(clone.molecule) }));
  const out: CheckEnzyme[] = [];
  for (const [name, own] of sitesByEnzyme(product)) {
    if (own.length > MAX_CHECK_CUTS) continue;
    const profile = enzymeProfile(own, product.length, product.topology, gel);
    out.push({
      name,
      profile,
      sites: own,
      wrong: wrongSites.map(({ clone, sites }) => {
        const theirs = sites.get(name);
        const lane =
          theirs === undefined
            ? gelProfile([], gel)
            : enzymeProfile(theirs, clone.molecule.length, clone.molecule.topology, gel);
        return {
          clone,
          profile: lane,
          apart: laneContrast(profile, lane, gel).contrast >= resolution,
        };
      }),
    });
  }
  const lanes = (e: CheckEnzyme) => ({ product: e.profile, wrong: e.wrong.map((w) => w.profile) });
  return out.sort(
    (a, b) =>
      (wrong.length === 0
        ? compareDiagnostic(a.profile, b.profile, gel)
        : compareCheckAll(lanes(a), lanes(b), gel)) || a.name.localeCompare(b.name),
  );
}

type ProductT = TFunction<'bench', 'product'>;

function cloneName(clone: WrongClone, t: ProductT): string {
  const name = t(`clones.${clone.kind}.name`);
  return clone.insertName === undefined
    ? name
    : t('withInsert', { name, insert: clone.insertName });
}

/** "tells all apart", or which wrong lanes the enzyme cannot tell from the product's. */
function describeCheck(e: CheckEnzyme, best: boolean, t: ProductT): string {
  if (e.wrong.length === 0) return best ? t('clearest') : '';
  const missed = e.wrong
    .filter((w) => !w.apart)
    .map((w) => t(`clones.${w.clone.kind}.label`).toLowerCase());
  if (missed.length === 0) return best ? t('separates') : '';
  return t('sameAs', { names: missed.join(t('separator')) });
}

/** The wrong lanes of `check`, each with its bands and the lanes it cannot be told from. */
function WrongLegend({ check, gel }: { readonly check: CheckEnzyme; readonly gel: GelOptions }) {
  const { t, i18n } = useTranslation('bench', { keyPrefix: 'product' });
  const { resolution } = { ...DEFAULT_GEL, ...gel };
  return (
    <ul className="bench__wrong" aria-label={t('legend')}>
      {check.wrong.map((w, i) => {
        const alike = check.wrong
          .filter(
            (o, k) =>
              k !== i &&
              o.profile.bands.length > 0 &&
              w.profile.bands.length > 0 &&
              laneContrast(w.profile, o.profile, gel).contrast < resolution,
          )
          .map((o) => t(`clones.${o.clone.kind}.label`));
        return (
          <li key={w.clone.kind + w.clone.name}>
            <b>{t(`clones.${w.clone.kind}.label`)}</b>
            {t('legendItem', {
              name: cloneName(w.clone, t),
              why: w.clone.uncutVector ? t('uncutEmpty') : t(`clones.${w.clone.kind}.why`),
            })}{' '}
            {w.profile.bands.length === 0
              ? t('uncut')
              : t('bandSentence', { bands: bandSizes(w.profile, i18n.getFixedT(null, 'digest')) })}
            {!w.apart && t('sameProduct')}
            {w.apart && alike.length > 0 && t('sameLane', { names: alike.join(t('separator')) })}
          </li>
        );
      })}
    </ul>
  );
}

/** The part a vector most likely is: the longest one in the tube. */
function longest(parts: readonly Ingredient[]): Ingredient | undefined {
  return parts.reduce<Ingredient | undefined>(
    (best, p) => (best === undefined || p.document.length > best.document.length ? p : best),
    undefined,
  );
}

/** The product's map, drawn as its SVG export draws it, and a digest to check it by. */
function ProductView({
  product,
  parts,
  onCheckPrimers,
  wrongClonesOf = emptyOnly,
}: {
  readonly product: SeqDocument;
  readonly parts: readonly Ingredient[];
  readonly onCheckPrimers?: ((vectorId: string) => void) | undefined;
  readonly wrongClonesOf?: ((vector: Ingredient) => readonly WrongClone[]) | undefined;
}) {
  const { t, i18n } = useTranslation('bench', { keyPrefix: 'product' });
  const digestT = i18n.getFixedT(null, 'digest');
  const gel = useGelOptions();
  const [vectorId, setVectorId] = useState('');
  const vector = parts.find((p) => p.id === vectorId) ?? longest(parts);
  // The reaction's own list of wrong clones for this vector (item 132),
  // capped to what the gel can show; the names past the cap are listed.
  const { shown: wrong, omittedClones: omitted } = useMemo(
    () => wrongLanes(vector === undefined ? [] : wrongClonesOf(vector)),
    [vector, wrongClonesOf],
  );
  const empty = wrong.find((w) => w.kind === 'empty')?.molecule ?? null;
  const enzymes = useMemo(() => checkEnzymes(product, wrong, gel), [product, wrong, gel]);
  const [picked, setPicked] = useState('');
  const [protocol, setProtocol] = useState(false);
  const check = enzymes.find((e) => e.name === picked) ?? enzymes[0];
  return (
    <>
      <h3 className="panel__heading">
        {product.name}
        <span className="panel__heading-note">
          {t('shape', {
            length: product.length.toLocaleString(i18n.language),
            shape: i18n.t(product.topology, { ns: 'common' }),
          })}
        </span>
      </h3>
      {/* The editor's own map renderer, read-only and in the app's colours,
          with the check digest's cuts marked. */}
      <div className="bench__map">
        <DiffMap
          doc={product}
          cutSites={check?.sites ?? NO_SITES}
          size={360}
          label={t('map', { name: product.name })}
          explore
        />
      </div>
      {product.metadata.lineage !== null && (
        <div className="panel__section">
          <button
            type="button"
            className="button button--small"
            data-tip={t('protocolTip')}
            onClick={() => {
              setProtocol(true);
            }}
          >
            {t('protocol')}
          </button>
          {protocol && (
            <ProtocolDialog
              doc={product}
              wrongClones={wrong}
              onClose={() => {
                setProtocol(false);
              }}
            />
          )}
        </div>
      )}
      {onCheckPrimers !== undefined && (
        <div className="panel__section">
          <h3 className="panel__heading">
            {t('pcr')}
            <span className="panel__heading-note">{t('pcrNote')}</span>
          </h3>
          <button
            type="button"
            className="button button--small"
            data-tip={t('primersTip')}
            onClick={() => {
              onCheckPrimers(vectorId);
            }}
          >
            {t('primers')}
          </button>
        </div>
      )}
      <div className="panel__section">
        <h3 className="panel__heading">
          {t('digest')}
          <span className="panel__heading-note">{t('digestNote')}</span>
        </h3>
        {parts.length > 1 && vector !== undefined && (
          <label className="panel__field panel__field--row">
            <span>{t('against')}</span>
            <select
              className="panel__select"
              aria-label={t('chooseVector')}
              value={vector.id}
              onChange={(e) => {
                setVectorId(e.target.value);
              }}
            >
              {parts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.document.name}, {p.document.length.toLocaleString(i18n.language)} bp
                </option>
              ))}
            </select>
          </label>
        )}
        {vector !== undefined && empty === null && (
          <p className="panel__note">
            {t(wrong.length === 0 ? 'vectorAlone' : 'vectorOpen', { name: vector.document.name })}
          </p>
        )}
        {check === undefined ? (
          <p className="panel__note">
            {t('noEnzyme', { name: product.name, max: MAX_CHECK_CUTS })}
          </p>
        ) : (
          <>
            <label className="panel__field panel__field--row">
              <span>{digestT('enzyme')}</span>
              <select
                className="panel__select"
                aria-label={t('chooseEnzyme')}
                value={check.name}
                onChange={(e) => {
                  setPicked(e.target.value);
                }}
              >
                {enzymes.map((e, i) => (
                  <option key={e.name} value={e.name}>
                    {t('digestOption', {
                      name: e.name,
                      bands: bandSizes(e.profile, digestT),
                      note: describeCheck(e, i === 0, t),
                    })}
                  </option>
                ))}
              </select>
            </label>
            {/* The wrong lanes first, the product last: the last lane is the
                one the gel writes sizes beside. An uncut circle is not a lane. */}
            <Gel
              lanes={[
                ...check.wrong
                  .filter((w) => w.profile.bands.length > 0)
                  .map((w) => ({ profile: w.profile, label: t(`clones.${w.clone.kind}.label`) })),
                { profile: check.profile, label: check.name },
              ]}
            />
            {check.wrong.length > 0 && <WrongLegend check={check} gel={gel} />}
            {omitted.length > 0 && (
              <p className="panel__note">
                {t('other', {
                  names: omitted.map((clone) => cloneName(clone, t)).join(t('otherSeparator')),
                })}
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}

/**
 * Draws the reaction's product in the Bench's preview column when one is available.
 */
export function BenchProduct({
  product,
  parts = NO_PARTS,
  onCheckPrimers,
  wrongClonesOf,
}: {
  readonly product: SeqDocument | null;
  /** What went into the tube, to pick the empty vector from (#78). */
  readonly parts?: readonly Ingredient[];
  /** Assembles the product and opens the clone check on it (item 120); absent, no such button. */
  readonly onCheckPrimers?: ((vectorId: string) => void) | undefined;
  /**
   * The wrong clones the reaction may give with this part as the vector
   * (item 132), most common first; by default the empty vector alone. Keep
   * it stable across renders, since the lanes are digested again when it
   * changes.
   */
  readonly wrongClonesOf?: ((vector: Ingredient) => readonly WrongClone[]) | undefined;
}) {
  const slot = useContext(BenchProductSlot);
  if (slot === null || product === null) return null;
  return createPortal(
    <ProductView
      product={product}
      parts={parts}
      onCheckPrimers={onCheckPrimers}
      wrongClonesOf={wrongClonesOf}
    />,
    slot,
  );
}
