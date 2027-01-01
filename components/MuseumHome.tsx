
"use client";

import { useEffect, useMemo, useState } from "react";

import {
  Search,
  Menu,
  X,
  ArrowRight,
  BookOpen,
  Landmark,
  Microscope,
  MapPin,
  Mail,
  Phone,
} from "lucide-react";

import { getSupabase, Category, Specimen } from "@/lib/supabase";

const ITEMS_PER_PAGE = 12;

export default function MuseumHome() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Specimen[]>([]);

  const [active, setActive] = useState("all");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [mobileMenu, setMobileMenu] = useState(false);

  // View More pagination
  const [displayCount, setDisplayCount] = useState(ITEMS_PER_PAGE);

  // Load categories and specimens from Supabase
  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const db = getSupabase();

        const [c, s] = await Promise.all([
          db
            .from("categories")
            .select("*")
            .eq("is_active", true)
            .order("sort_order"),

          db
            .from("specimens")
            .select("*")
            .eq("is_active", true)
            .order("created_at", { ascending: false }),
        ]);

        if (c.error) throw c.error;
        if (s.error) throw s.error;

        if (alive) {
          setCategories(c.data || []);
          setItems(s.data || []);
        }
      } catch (e) {
        if (alive) {
          setError(
            e instanceof Error
              ? e.message
              : "Unable to load catalogue."
          );
        }
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      alive = false;
    };
  }, []);

  // Search and category filtering
  const visible = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchesCategory =
        active === "all" || item.category_id === active;

      const matchesSearch = [
        item.name,
        item.catalogue_no,
        item.description,
      ].some((value) =>
        (value || "").toLowerCase().includes(searchText)
      );

      return matchesCategory && matchesSearch;
    });
  }, [items, active, search]);

  // Display limited specimens
  const displayedItems = useMemo(() => {
    return visible.slice(0, displayCount);
  }, [visible, displayCount]);

  // Reset pagination on search/category changes
  useEffect(() => {
    setDisplayCount(ITEMS_PER_PAGE);
  }, [active, search]);

  // Category name
  const categoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name || "Collection";

  // View More button handler
  const handleViewMore = () => {
    setDisplayCount((prev) =>
      Math.min(prev + ITEMS_PER_PAGE, visible.length)
    );
  };

  return (
    <main>

      {/* HEADER */}
      <header className="site-header">

        <a className="brand" href="#">
          <span className="brand-mark">
            <Landmark size={23} />
          </span>

          <span>
            <b>FMT MUSEUM</b>
            <small style={{ letterSpacing: "0.55em" }}>
              AIIMS PATNA
            </small>
          </span>
        </a>

        <nav className={mobileMenu ? "nav open" : "nav"}>

          <a href="#collections" onClick={() => setMobileMenu(false)}>
            Collections
          </a>

          <a href="#about" onClick={() => setMobileMenu(false)}>
            About
          </a>

          <a href="#visit" onClick={() => setMobileMenu(false)}>
            Visit
          </a>

          <a href="#contact" onClick={() => setMobileMenu(false)}>
            Contact
          </a>

          <a className="admin-link" href="./admin/">
            Admin Login <ArrowRight size={15} />
          </a>

        </nav>

        <button
          className="mobile-toggle"
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label="Toggle menu"
        >
          {mobileMenu ? <X /> : <Menu />}
        </button>

      </header>

      {/* HERO SECTION */}
      <section className="hero">

        <div className="hero-overlay" />

        <div className="hero-content">

          <div className="eyebrow light">
            OBSERVE&nbsp; · &nbsp;INTERPRET&nbsp; · &nbsp;LEARN
          </div>

          <h1>
            Evidence tells
            <br />
            <em>a story.</em>
          </h1>

          <p>
            A teaching collection of the Department of Forensic
            Medicine &amp; Toxicology, AIIMS Patna.
          </p>

          <a className="button button-light" href="#collections">
            Explore the collection <ArrowRight size={17} />
          </a>

        </div>

        <div className="hero-note">
          <span>01 / DIGITAL MUSEUM</span>
          <span>LEARNING THROUGH OBSERVATION</span>
        </div>

      </section>

      {/* ABOUT SECTION */}
      <section className="intro section" id="about">

        <div className="section-kicker">
          01 / OUR PURPOSE
        </div>

        <div>
          <h2>
            Where medical science meets careful observation.
          </h2>

          <p>
            Designed for undergraduate and postgraduate teaching,
            the museum supports the study of injuries, medicolegal
            evidence, toxic agents and pathological specimens in a
            respectful academic setting.
          </p>
        </div>

        <div className="intro-icon">
          <Microscope size={48} strokeWidth={1} />
        </div>

      </section>

      {/* COLLECTION SECTION */}
      <section className="collection section" id="collections">

        <div className="collection-head">

          <div>
            <div className="section-kicker">
              02 / THE COLLECTION
            </div>

            <h2>Study the evidence.</h2>

            <p>
              Explore the museum collection by category.
              Select an exhibit to view its details.
            </p>
          </div>

          <div className="collection-count">

            <strong>
              {items.length.toString().padStart(2, "0")}
            </strong>

            <span>
              CATALOGUED
              <br />
              EXHIBITS
            </span>

          </div>

        </div>

        {/* CATEGORY FILTER */}
        <div className="category-strip">

          <button
            className={active === "all" ? "filter active" : "filter"}
            onClick={() => setActive("all")}
          >
            All exhibits
            <span>{items.length}</span>
          </button>

          {categories.map((c) => (

            <button
              key={c.id}
              className={
                active === c.id ? "filter active" : "filter"
              }
              onClick={() => setActive(c.id)}
            >
              {c.name}

              <span>
                {items.filter(
                  (i) => i.category_id === c.id
                ).length}
              </span>

            </button>

          ))}

        </div>

        {/* SEARCH BOX */}
        <div className="search-box">

          <Search size={18} />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search specimen name, catalogue number or description..."
          />

          {search && (
            <button onClick={() => setSearch("")}>
              Clear
            </button>
          )}

        </div>

        {/* SPECIMEN DISPLAY */}
        {loading ? (

          <div className="empty-state">
            Loading museum collection...
          </div>

        ) : error ? (

          <div className="empty-state error">
            {error}
            <br />
            <small>
              Check the Supabase setup and database SQL instructions
              in README.
            </small>
          </div>

        ) : visible.length === 0 ? (

          <div className="empty-state">
            No specimens found. Please try another search or category.
          </div>

        ) : (

          <>

            {/* SPECIMEN GRID */}
            <div className="specimen-grid">

              {displayedItems.map((item, index) => (

                <a
                  className="specimen-card"
                  key={item.id}
                  href={`/specimen?id=${encodeURIComponent(item.id)}`}
                  style={{
                    textDecoration: "none",
                    color: "inherit",
                    textAlign: "left",
                  }}
                >

                  <div className="specimen-image">

                    {item.image_url ? (

                      <img
                        src={item.image_url}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                      />

                    ) : (

                      <div className="image-placeholder">
                        <Microscope size={38} />
                        <span>IMAGE NOT AVAILABLE</span>
                      </div>

                    )}

                    <span className="card-number rounded-full">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                  </div>

                  <div className="specimen-info">

                    <div className="card-category">
                      {categoryName(item.category_id)}
                    </div>

                    <h3>{item.name}</h3>

                    {item.catalogue_no && (
                      <div className="catalogue">
                        CAT. NO. {item.catalogue_no}
                      </div>
                    )}

                    <p>
                      {item.description ||
                        "View specimen details and educational information."}
                    </p>

                    <span className="view-detail">
                      View exhibit <ArrowRight size={15} />
                    </span>

                  </div>

                </a>

              ))}

            </div>

            {/* VIEW MORE BUTTON */}
            {displayCount < visible.length && (

              <div className="view-more-container">

                <button
                  type="button"
                  className="view-more-button"
                  onClick={handleViewMore}
                >

                  View More
                  <ArrowRight size={17} />

                </button>

                <p>
                  Showing {displayedItems.length} of {visible.length} exhibits
                </p>

              </div>

            )}

            {/* ALL SPECIMENS DISPLAYED */}
            {displayCount >= visible.length && visible.length > ITEMS_PER_PAGE && (

              <div className="end-message">
                You have viewed all {visible.length} specimens.
              </div>

            )}

          </>

        )}

      </section>

      {/* LEARNING SECTION */}
      <section className="learning-band">

        <div className="learning-icon">
          <BookOpen size={34} />
        </div>

        <div>

          <div className="section-kicker light">
            FOR STUDENTS &amp; EDUCATORS
          </div>

          <h2>Built for meaningful learning.</h2>

          <p>
            Guided museum sessions connect classroom concepts
            with real-world forensic practice.
          </p>

        </div>

      </section>

      {/* VISIT SECTION */}
      <section className="visit section" id="visit">

        <div>

          <div className="section-kicker">
            03 / PLAN YOUR VISIT
          </div>

          <h2>Visit the museum.</h2>

          <p>
            Academic groups and visitors may arrange a visit
            with prior permission of the department.
          </p>

        </div>

        <div className="visit-details">

          <div>
            <MapPin />

            <span>
              <b>LOCATION</b>
              <br />
              Department of Forensic Medicine &amp; Toxicology
              <br />
              AIIMS Patna, Patna, Bihar – 801507
            </span>
          </div>

          <div>
            <BookOpen />

            <span>
              <b>VISITING HOURS</b>
              <br />
              Monday–Friday
              <br />
              10:00 AM – 4:00 PM
              <br />
              <small>By prior academic appointment</small>
            </span>
          </div>

        </div>

      </section>

      {/* FOOTER */}
      <footer id="contact">

        <div className="footer-brand">

          <Landmark size={25} />

          <div>
            <b>FMT MUSEUM</b>

            <small>
              Department of Forensic Medicine &amp; Toxicology
              <br />
              <p style={{ letterSpacing: "0.028em" }}>
              All India Institute of Medical Sciences, Patna
              </p>
            </small>
          </div>

        </div>

        <div className="footer-contact">

          <span>
            <Mail size={15} />
            fmtmuseumaiimspatna@gmail.com
          </span>

          <span>
            <Phone size={15} />
            +91 8544423427
          </span>

        </div>

        <div className="copyright">
          © {new Date().getFullYear()} FMT Museum, AIIMS Patna.
          For educational purposes only.
        </div>

      </footer>

    </main>
  );
}
