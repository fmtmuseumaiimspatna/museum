
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Landmark,
  Microscope,
  Mail,
  Phone,
} from "lucide-react";

import { getSupabase, Category, Specimen } from "@/lib/supabase";
import PageQRCode from "@/components/PageQRCode";

function SpecimenDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  const [specimen, setSpecimen] = useState<Specimen | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) {
      setError("No specimen ID provided.");
      setLoading(false);
      return;
    }

    let alive = true;

    async function load() {
      try {
        const db = getSupabase();

        // Fetch specimen and category together
        const { data, error: fetchError } = await db
          .from("specimens")
          .select(`
            *,
            categories (
              *
            )
          `)
          .eq("id", id)
          .single();

        if (fetchError) throw fetchError;

        if (alive && data) {
          const { categories, ...specimenData } = data;

          setSpecimen(specimenData as Specimen);
          setCategory(categories as Category | null);
        }
      } catch (e) {
        if (alive) {
          setError(
            e instanceof Error
              ? e.message
              : "Specimen not found."
          );
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();

    return () => {
      alive = false;
    };
  }, [id]);

  return (
    <main>
      {/* Header */}
      <header className="site-header">
        <a className="brand" href="/">
          <span className="brand-mark">
            <Landmark size={23} />
          </span>
          <span>
            <b>FMT MUSEUM-001</b>
            <small style={{ letterSpacing: '0.55em' }}>AIIMS PATNA</small>
          </span>
        </a>

        <nav className="nav">
          <a href="/#collections">Collections</a>
          <a href="/#about">About</a>
          <a href="/#visit">Visit</a>
          <a href="/#contact">Contact</a>
        </nav>
      </header>

      <section
        className="section"
        style={{
          paddingTop: "10px",
          minHeight: "75vh",
        }}
      >
        <a
          href="/#collections"
          className="filter"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "28px",
            textDecoration: "none",
          }}
        >
          <ArrowLeft size={16} />
          Back to Collection
        </a>

        {loading ? (
          <div className="empty-state">
            Loading specimen details...
          </div>
        ) : error || !specimen ? (
          <div className="empty-state error">
            {error || "Specimen not found."}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "40px",
              alignItems: "start",
              background: "#fff",
              padding: "6px",
              borderRadius: "12px",
              border: "1px solid rgba(0,0,0,0.08)",
            }}
          >
            <div>
              {specimen.image_url ? (
                <img
                  src={specimen.image_url}
                  alt={specimen.name}
                  fetchPriority="high"
                  decoding="async"
                  style={{
                    width: "100%",
                    borderRadius: "8px",
                    objectFit: "contain",
                    maxHeight: "550px",
                  }}
                />
              ) : (
                <div
                  className="image-placeholder"
                  style={{
                    minHeight: "340px",
                    borderRadius: "8px",
                  }}
                >
                  <Microscope size={48} />
                  <span>IMAGE NOT AVAILABLE</span>
                </div>
              )}
            </div>

            <div className="detail-body">
              <div className="section-kicker">
                {category?.name || "Collection"}
              </div>

              <h1
                style={{
                  marginTop: "8px",
                  marginBottom: "8px",
                  fontSize: "2rem",
                }}
              >
                {specimen.name}
              </h1>

              {specimen.catalogue_no && (
                <div
                  className="catalogue"
                  style={{ marginBottom: "20px" }}
                >
                  CATALOGUE NO. {specimen.catalogue_no}
                </div>
              )}

              <p
                style={{
                  lineHeight: 1.75,
                  marginBottom: "24px",
                }}
              >
                {specimen.description}
              </p>

              {specimen.identifying_features && (
                <div style={{ marginBottom: "24px" }}>
                  <h4 style={{ marginBottom: "8px" }}>
                    Identifying features
                  </h4>
                  <p style={{ lineHeight: 1.65, text-align: justify; }}>
                    {specimen.identifying_features}
                  </p>
                </div>
              )}

              {specimen.educational_value && (
                <div>
                  <h4 style={{ marginBottom: "8px" }}>
                    Educational value
                  </h4>
                  <p style={{ lineHeight: 1.65, text-align: justify; }}>
                    {specimen.educational_value}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* QR code rendered independently */}
        <PageQRCode />
      </section>

      {/* Footer */}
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

export default function SpecimenPage() {
  return (
    <Suspense
      fallback={
        <div className="empty-state">
          Loading specimen...
        </div>
      }
    >
      <SpecimenDetailContent />
    </Suspense>
  );
}
