
"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Globe2,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Sparkles,
} from "lucide-react";

import { supabase } from "@/lib/supabase-client";

import type {
  Project,
  ProjectInsert,
} from "@/types";

// ============================================
// TYPES
// ============================================

interface ProjectPageProps {
  onCreated?: (project: Project) => void;
}

interface ProjectForm {
  name: string;
  description: string;
  country: string;
  region: string;
  city: string;
  suburb: string;
  phone: string;
  email: string;
}

interface LocationResult {
  city: string | null;
  town: string | null;
  village: string | null;
  suburb: string | null;
  state: string | null;
  country: string | null;
}

type LocationStatus =
  | "idle"
  | "loading"
  | "success"
  | "error";

// ============================================
// INPUT STYLES
// ============================================

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-gray-50/80 px-4 py-3 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-gray-500 dark:focus:bg-white/[0.06]";

interface FieldProps {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  autoComplete?: string;
}

function Field({
  label,
  placeholder,
  value,
  onChange,
  required = false,
  type = "text",
  autoComplete,
}: FieldProps) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
        {required && (
          <span className="ml-1 text-emerald-600">*</span>
        )}
      </label>

      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </div>
  );
}

// ============================================
// PROJECT PAGE
// ============================================

export default function ProjectPage({
  onCreated,
}: ProjectPageProps) {
  const [form, setForm] = useState<ProjectForm>({
    name: "",
    description: "",
    country: "",
    region: "",
    city: "",
    suburb: "",
    phone: "",
    email: "",
  });

  const [locationStatus, setLocationStatus] =
    useState<LocationStatus>("idle");

  const [locationMessage, setLocationMessage] =
    useState("");

  const [isSaving, setIsSaving] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  // ==========================================
  // UPDATE FORM
  // ==========================================

  function updateField(
    field: keyof ProjectForm,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  // ==========================================
  // GET USER LOCATION
  // ==========================================

  function detectLocation() {
    setLocationMessage("");
    setErrorMessage("");
    setSuccessMessage("");

    if (!navigator.geolocation) {
      setLocationStatus("error");

      setLocationMessage(
        "Your browser does not support location detection. Please enter your location manually."
      );

      return;
    }

    setLocationStatus("loading");

    setLocationMessage(
      "Detecting your location and finding your address..."
    );

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;

          // Call the PostgreSQL database function
          const { data, error } = await supabase.rpc(
            "get_location",
            {
              latitude,
              longitude,
            }
          );

          if (error) {
            throw new Error(error.message);
          }

          const result = (
            data as LocationResult[] | null
          )?.[0];

          if (!result) {
            throw new Error(
              "We could not retrieve your location."
            );
          }

          // Automatically fill available address fields.
          // Missing fields remain available for manual entry.

          setForm((current) => ({
            ...current,

            country:
              result.country ?? current.country,

            region:
              result.state ?? current.region,

            city:
              result.city ??
              result.town ??
              result.village ??
              current.city,

            suburb:
              result.suburb ?? current.suburb,
          }));

          const hasLocation =
            result.country ||
            result.state ||
            result.city ||
            result.town ||
            result.village ||
            result.suburb;

          if (hasLocation) {
            setLocationStatus("success");

            setLocationMessage(
              "Location detected! Your available address details have been filled in. You can review and edit them."
            );
          } else {
            setLocationStatus("error");

            setLocationMessage(
              "Your coordinates were detected, but no address details were found. Please enter your location manually."
            );
          }
        } catch (error) {
          setLocationStatus("error");

          setLocationMessage(
            error instanceof Error
              ? error.message
              : "Unable to retrieve your address."
          );
        }
      },

      (error) => {
        setLocationStatus("error");

        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationMessage(
              "Location permission was denied. Allow location access in your browser settings or enter your address manually."
            );
            break;

          case error.POSITION_UNAVAILABLE:
            setLocationMessage(
              "Your current location is unavailable. Please try again or enter your address manually."
            );
            break;

          case error.TIMEOUT:
            setLocationMessage(
              "Location detection timed out. Please try again."
            );
            break;

          default:
            setLocationMessage(
              "Something went wrong while detecting your location."
            );
        }
      },

      {
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 600000,
      }
    );
  }

  // ==========================================
  // CREATE PROJECT
  // ==========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!form.name.trim()) {
      setErrorMessage("Please enter your project name.");
      return;
    }

    if (!form.country.trim()) {
      setErrorMessage("Please enter your country.");
      return;
    }

    setIsSaving(true);

    try {
      // Get authenticated user
      const {
        data: authData,
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        throw authError;
      }

      const user = authData.user;

      if (!user) {
        throw new Error(
          "You must be signed in to create a project."
        );
      }

      // Your Project table has one location column.
      // Store suburb and city together.

      const locationParts = [
        form.suburb.trim(),
        form.city.trim(),
      ].filter(Boolean);

      const location = [
        ...new Set(locationParts),
      ].join(", ");

      // Match your existing ProjectInsert type
      const payload: ProjectInsert = {
        user_id: user.id,

        name: form.name.trim(),

        description:
          form.description.trim() || null,

        country: form.country.trim(),

        region:
          form.region.trim() || null,

        location:
          location || null,

        logo_url: null,

        phone:
          form.phone.trim() || null,

        email:
          form.email.trim() || null,

        is_active: true,

        is_verified: false,
      };

      // Insert into Supabase
      const {
        data,
        error,
      } = await supabase
        .from("projects")
        .insert(payload)
        .select()
        .single();

      if (error) {
        throw error;
      }

      const createdProject = data as Project;

      setSuccessMessage(
        "Your project has been created successfully!"
      );

      // Notify parent component if supplied
      onCreated?.(createdProject);

    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while creating your project."
      );
    } finally {
      setIsSaving(false);
    }
  }

  // ==========================================
  // UI
  // ==========================================

  return (
    <main className="min-h-screen bg-[#f6f9f7] px-4 py-10 dark:bg-[#07130f] sm:px-6 lg:py-16">

      <div className="mx-auto max-w-4xl">

        {/* HEADER */}

        <div className="mb-8 text-center">

          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/20">
            <Building2 size={27} />
          </div>

          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold tracking-wide text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
            <Sparkles size={13} />
            PROJECT SETUP
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-gray-950 dark:text-white sm:text-4xl">
            Let's set up your project
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-gray-500 dark:text-gray-400 sm:text-base">
            Tell us about your business and where it
            operates. We'll take care of the rest.
          </p>

        </div>

        {/* MAIN FORM CARD */}

        <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-xl shadow-gray-900/[0.03] dark:border-white/[0.08] dark:bg-[#0c1c16] dark:shadow-black/20">

          <form onSubmit={handleSubmit}>

            <div className="space-y-9 p-5 sm:p-8 lg:p-10">

              {/* PROJECT DETAILS */}

              <section className="space-y-5">

                <div className="flex items-start gap-3">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <Building2 size={19} />
                  </div>

                  <div>
                    <h2 className="font-semibold text-gray-900 dark:text-white">
                      Project information
                    </h2>

                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Give your project a name and
                      introduce what it does.
                    </p>
                  </div>

                </div>

                <Field
                  label="Project name"
                  placeholder="e.g. Bright Future Hospital"
                  value={form.name}
                  onChange={(value) =>
                    updateField("name", value)
                  }
                  required
                />

                <div className="space-y-2">

                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Project description
                  </label>

                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      updateField(
                        "description",
                        event.target.value
                      )
                    }
                    placeholder="Tell customers a little about your business and the services you provide..."
                    rows={4}
                    className={`${inputClass} resize-none`}
                  />

                  <p className="text-xs text-gray-400">
                    A short description helps customers
                    understand your business.
                  </p>

                </div>

              </section>

              <div className="h-px bg-gray-100 dark:bg-white/[0.07]" />

              {/* LOCATION SECTION */}

              <section className="space-y-5">

                <div className="flex items-start gap-3">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <MapPin size={19} />
                  </div>

                  <div>
                    <h2 className="font-semibold text-gray-900 dark:text-white">
                      Business location
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
                      Where is your business located?
                      We can automatically fill in your
                      address.
                    </p>
                  </div>

                </div>

                {/* LOCATION DETECTION CARD */}

                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/[0.07] sm:p-5">

                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                    <div className="flex items-start gap-3">

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm dark:bg-white/10 dark:text-emerald-400">
                        <Navigation size={19} />
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                          Automatically detect location
                        </h3>

                        <p className="mt-1 max-w-md text-xs leading-5 text-gray-600 dark:text-gray-400">
                          Allow your browser to access
                          your location. We'll use it to
                          fill in your country, region,
                          city and suburb.
                        </p>
                      </div>

                    </div>

                    <button
                      type="button"
                      onClick={detectLocation}
                      disabled={locationStatus === "loading"}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition-all hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                    >
                      {locationStatus === "loading" ? (
                        <>
                          <Loader2
                            size={16}
                            className="animate-spin"
                          />
                          Detecting...
                        </>
                      ) : (
                        <>
                          <Compass size={16} />
                          Use my location
                        </>
                      )}
                    </button>

                  </div>

                  {/* LOCATION STATUS */}

                  {locationMessage && (
                    <div
                      className={`mt-4 flex items-start gap-2 border-t border-emerald-200/70 pt-3 text-xs leading-5 dark:border-emerald-500/20 ${
                        locationStatus === "error"
                          ? "text-red-600 dark:text-red-400"
                          : locationStatus === "success"
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-gray-600 dark:text-gray-400"
                      }`}
                    >
                      {locationStatus === "loading" ? (
                        <Loader2
                          size={15}
                          className="mt-0.5 shrink-0 animate-spin"
                        />
                      ) : locationStatus === "success" ? (
                        <CheckCircle2
                          size={15}
                          className="mt-0.5 shrink-0"
                        />
                      ) : (
                        <AlertCircle
                          size={15}
                          className="mt-0.5 shrink-0"
                        />
                      )}

                      <p>{locationMessage}</p>
                    </div>
                  )}

                </div>

                {/* LOCATION FIELDS */}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                  <Field
                    label="Country"
                    placeholder="e.g. Ghana"
                    value={form.country}
                    onChange={(value) =>
                      updateField("country", value)
                    }
                    required
                    autoComplete="country-name"
                  />

                  <Field
                    label="Region / State"
                    placeholder="e.g. Greater Accra Region"
                    value={form.region}
                    onChange={(value) =>
                      updateField("region", value)
                    }
                    autoComplete="address-level1"
                  />

                  <Field
                    label="City / Town / Village"
                    placeholder="e.g. Accra"
                    value={form.city}
                    onChange={(value) =>
                      updateField("city", value)
                    }
                    autoComplete="address-level2"
                  />

                  <Field
                    label="Suburb / Neighbourhood"
                    placeholder="e.g. Airport Residential Area"
                    value={form.suburb}
                    onChange={(value) =>
                      updateField("suburb", value)
                    }
                    autoComplete="address-line2"
                  />

                </div>

                <div className="flex items-start gap-2 rounded-xl bg-gray-50 p-3 dark:bg-white/[0.035]">

                  <Globe2
                    size={16}
                    className="mt-0.5 shrink-0 text-gray-400"
                  />

                  <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                    Missing location details? No problem.
                    You can enter your country, region,
                    city or suburb manually. All location
                    fields can be edited.
                  </p>

                </div>

              </section>

              <div className="h-px bg-gray-100 dark:bg-white/[0.07]" />

              {/* CONTACT DETAILS */}

              <section className="space-y-5">

                <div className="flex items-start gap-3">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <Phone size={19} />
                  </div>

                  <div>
                    <h2 className="font-semibold text-gray-900 dark:text-white">
                      Contact information
                    </h2>

                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      How can customers reach your business?
                    </p>
                  </div>

                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                  <div className="relative">
                    <div className="pointer-events-none absolute left-4 top-[42px] text-gray-400">
                      <Phone size={16} />
                    </div>

                    <Field
                      label="Business phone"
                      placeholder="+233 XX XXX XXXX"
                      value={form.phone}
                      onChange={(value) =>
                        updateField("phone", value)
                      }
                      type="tel"
                      autoComplete="tel"
                    />

                  </div>

                  <div className="relative">
                    <div className="pointer-events-none absolute left-4 top-[42px] text-gray-400">
                      <Mail size={16} />
                    </div>

                    <Field
                      label="Business email"
                      placeholder="business@example.com"
                      value={form.email}
                      onChange={(value) =>
                        updateField("email", value)
                      }
                      type="email"
                      autoComplete="email"
                    />

                  </div>

                </div>

              </section>

            </div>

            {/* FORM FOOTER */}

            <div className="border-t border-gray-100 bg-gray-50/70 p-5 dark:border-white/[0.07] dark:bg-black/10 sm:px-8 sm:py-6">

              {/* ERRORS */}

              {errorMessage && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
                >
                  <AlertCircle
                    size={17}
                    className="mt-0.5 shrink-0"
                  />
                  {errorMessage}
                </div>
              )}

              {/* SUCCESS */}

              {successMessage && (
                <div
                  role="status"
                  className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400"
                >
                  <CheckCircle2 size={17} />
                  {successMessage}
                </div>
              )}

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <CheckCircle2
                    size={15}
                    className="text-emerald-600"
                  />
                  Your project information is securely
                  saved to your account.
                </div>

                <button
                  type="submit"
                  disabled={isSaving || Boolean(successMessage)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-700/15 transition-all hover:-translate-y-0.5 hover:bg-[var(--brand-bright)] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {isSaving ? (
                    <>
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />
                      Creating project...
                    </>
                  ) : successMessage ? (
                    <>
                      <CheckCircle2 size={17} />
                      Project created
                    </>
                  ) : (
                    <>
                      Create my project
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

              </div>

            </div>

          </form>

        </div>

        {/* BOTTOM NOTE */}

        <p className="mt-6 text-center text-xs text-gray-400">
          Powered by ServeNext · Built for better
          business experiences.
        </p>

      </div>

    </main>
  );
}
