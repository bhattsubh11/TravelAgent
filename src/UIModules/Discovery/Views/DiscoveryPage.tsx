import { ArrowDown, ArrowUpRight, Heart, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { TravelImage } from '@/shared/components/TravelImage';
import { useDiscoveryViewModel } from '../ViewModels/useDiscoveryViewModel';
import { SearchForm } from '../Components/SearchForm';
export function DiscoveryPage() {
  const vm = useDiscoveryViewModel();
  return (
    <>
      <section className="hero-intro">
        <p className="eyebrow flex items-center justify-center gap-2">
          <span className="small-line" /> LESS PLANNING. MORE TOGETHER.{' '}
          <span className="small-line" />
        </p>
        <h1>
          Where will love
          <br className="mobile-break" /> take you <em>next?</em>
        </h1>
        <p className="hero-subtitle">
          Discover romantic escapes, thoughtfully researched and ranked just for you.
        </p>
      </section>
      <section className="hero-photograph" aria-label="An escape for two">
        <img
          src="/images/resort-sunset.png"
          alt="A couple relaxing beside a tropical infinity pool overlooking lush jungle at sunset"
          fetchPriority="high"
          width="1376"
          height="768"
        />
        <div className="photo-caption">
          <span>A LITTLE FURTHER. A LITTLE CLOSER.</span>
          <a href="#plan" aria-label="Plan your escape">
            <ArrowDown size={19} />
          </a>
        </div>
      </section>
      <div className="page-container">
        <SearchForm vm={vm} />
        <section
          id="destinations"
          className="inspiration-section"
          aria-labelledby="inspiration-title"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">SOMEWHERE BEAUTIFUL, TOGETHER</p>
              <h2 id="inspiration-title">
                Follow your <em>feeling.</em>
              </h2>
            </div>
            <p>
              From quiet shores to curious cities,
              <br />
              find a place to call yours.
            </p>
          </div>
          <div className="country-grid">
            {vm.countries.map((country, index) => (
              <article className="country-card" key={country.code}>
                <button
                  className="country-image-button"
                  onClick={() => vm.exploreCountry(country.code)}
                  aria-label={`Plan a trip to ${country.name}`}
                >
                  <TravelImage src={country.image} alt={`Travel inspiration for ${country.name}`} />
                  <span className="country-number">0{index + 1}</span>
                  <span className="country-arrow">
                    <ArrowUpRight size={19} />
                  </span>
                </button>
                <h3>{country.name}</h3>
                <p>{country.tagline}</p>
                <a
                  className="image-credit"
                  href={country.imageCreditUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Photo: {country.imageCredit}
                </a>
              </article>
            ))}
          </div>
        </section>
        <section id="how-it-works" className="how-section" aria-labelledby="how-title">
          <div className="how-intro">
            <span className="eyebrow">THOUGHTFULLY PLANNED</span>
            <h2 id="how-title">
              The journey starts
              <br />
              with <em>the two of you.</em>
            </h2>
            <p>
              A little inspiration. A clearer shortlist.
              <br />
              More room for the moments that matter.
            </p>
          </div>
          <div className="how-steps">
            {[
              {
                icon: SlidersHorizontal,
                title: 'Tell us your kind of escape',
                text: 'Pick a place, a budget, and the things you love doing together.',
              },
              {
                icon: Search,
                title: 'Watch the research unfold',
                text: 'Explore a simulation of how future agents could gather and evaluate travel inspiration.',
              },
              {
                icon: Heart,
                title: 'Find your shared favourite',
                text: 'Compare sample destinations, explore the details, and dream a little.',
              },
            ].map((step, index) => (
              <div className="how-step" key={step.title}>
                <span className="step-icon">
                  <step.icon size={19} />
                </span>
                <div>
                  <span className="eyebrow">0{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <div className="closing-note">
          <Sparkles size={18} />
          <p>
            The best part of any destination? <em>Being there together.</em>
          </p>
        </div>
      </div>
    </>
  );
}
