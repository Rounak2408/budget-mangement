"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { FormEvent, useEffect, useState } from "react"

const slides = [
  {
    text: "Spend with intention, save with purpose.",
    author: "Smart Expense Tracker",
    image: "/placeholder.jpg",
  },
  {
    text: "Every rupee has a job. Assign it wisely.",
    author: "Money Mentor",
    image: "/placeholder-logo.png",
  },
  {
    text: "Track today to enjoy tomorrow.",
    author: "Financial Wisdom",
    image: "/placeholder-user.jpg",
  },
  {
    text: "Budgets are dreams with rupee-sign deadlines.",
    author: "Finance Coach",
    image: "/placeholder.svg",
  },
]

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<"register" | "login">("register")
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [slideIndex, setSlideIndex] = useState(0)

  const activeSlide = slides[slideIndex]

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    const isLoggedIn = window.localStorage.getItem("isLoggedIn")
    if (isLoggedIn === "true") {
      router.replace("/dashboard")
    }
  }, [router])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setInfo(null)

    if (mode === "register") {
      if (!fullName || !email || !password || !confirmPassword) {
        setError("Please fill in all registration fields.")
        return
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.")
        return
      }
      window.localStorage.setItem("registeredName", fullName)
      window.localStorage.setItem("registeredEmail", email)
      window.localStorage.setItem("registeredPassword", password)
      window.localStorage.setItem("currentUserName", fullName)
      setInfo("Account created successfully. Please log in.")
      setMode("login")
      setPassword("")
      setConfirmPassword("")
      return
    }

    if (!email || !password) {
      setError("Please fill in both email and password.")
      return
    }

    const registeredEmail = window.localStorage.getItem("registeredEmail")
    const registeredPassword = window.localStorage.getItem("registeredPassword")
    if (registeredEmail && registeredPassword) {
      if (email !== registeredEmail || password !== registeredPassword) {
        setError("Incorrect email or password.")
        return
      }
    }

    setIsSubmitting(true)
    setTimeout(() => {
      const friendlyEmailName = email.split("@")[0]
      const properlyCasedEmailName = friendlyEmailName ? friendlyEmailName[0].toUpperCase() + friendlyEmailName.slice(1) : "Friend"
      const storedDisplayName =
        window.localStorage.getItem("registeredName") || window.localStorage.getItem("userName") || properlyCasedEmailName
      window.localStorage.setItem("isLoggedIn", "true")
      window.localStorage.setItem("userName", storedDisplayName)
      if (remember) {
        window.localStorage.setItem("rememberEmail", email)
      } else {
        window.localStorage.removeItem("rememberEmail")
      }
      router.push("/dashboard")
    }, 600)
  }

  const handleModeChange = (nextMode: "register" | "login") => {
    setMode(nextMode)
    setError(null)
    setInfo(null)

    if (nextMode === "login" && typeof window !== "undefined") {
      const rememberedEmail = window.localStorage.getItem("rememberEmail")
      if (rememberedEmail) {
        setEmail(rememberedEmail)
      }
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }
    const rememberedEmail = window.localStorage.getItem("rememberEmail")
    if (rememberedEmail) {
      setEmail(rememberedEmail)
      setMode("login")
    }
  }, [])

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="grid min-h-screen lg:grid-cols-2">
        <section className="relative hidden overflow-hidden text-white lg:block">
          <Image
            key={activeSlide.image}
            src={activeSlide.image}
            alt="Smart expense tracker illustration"
            fill
            priority
            className="object-cover scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-slate-900/80 to-slate-950/90" />
          <div className="relative z-10 flex h-full flex-col justify-between p-10">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-teal-200">Smart Expense Tracker</p>
              <h1 className="mt-6 text-4xl font-bold leading-tight">Make every rupee count.</h1>
              <p className="mt-4 max-w-sm text-sm text-slate-200/80">
                Visualize budgets, track spending streaks, and celebrate every rupee saved.
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-8 backdrop-blur transition-all duration-500 ease-out">
              <p className="text-xl italic leading-relaxed">&ldquo;{activeSlide.text}&rdquo;</p>
              <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-teal-200">{activeSlide.author}</p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-12 sm:px-10">
          <div className="w-full max-w-md space-y-10">
            <header className="space-y-2 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500/10 text-2xl">
                💰
              </div>
              <h2 className="text-3xl font-bold">Welcome back</h2>
              <p className="text-sm text-muted-foreground">Log in to access your smart expense dashboard</p>
            </header>

            <div className="grid grid-cols-2 rounded-full border border-border bg-muted/40 p-1 text-sm font-medium">
              <button
                type="button"
                onClick={() => handleModeChange("register")}
                className={`rounded-full px-4 py-2 transition ${
                  mode === "register" ? "bg-white text-slate-900 shadow" : "text-muted-foreground"
                }`}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => handleModeChange("login")}
                className={`rounded-full px-4 py-2 transition ${
                  mode === "login" ? "bg-white text-slate-900 shadow" : "text-muted-foreground"
                }`}
              >
                Registered user
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-border bg-card p-8 shadow-lg">
              {mode === "register" && (
                <div className="space-y-1">
                  <label className="text-sm font-medium">Full name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Riya Sharma"
                    className="w-full rounded-lg border border-border bg-transparent px-4 py-2 text-base focus:border-ring focus:outline-none"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-sm font-medium">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-border bg-transparent px-4 py-2 text-base focus:border-ring focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-border bg-transparent px-4 py-2 text-base focus:border-ring focus:outline-none"
                />
              </div>

              {mode === "register" && (
                <div className="space-y-1">
                  <label className="text-sm font-medium">Confirm password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-border bg-transparent px-4 py-2 text-base focus:border-ring focus:outline-none"
                  />
                </div>
              )}

              <div className="flex items-center justify-between text-sm">
                {mode === "login" ? (
                  <>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(event) => setRemember(event.target.checked)}
                        className="h-4 w-4 rounded border-border text-teal-500 accent-teal-500"
                      />
                      Remember me
                    </label>
                    <button
                      type="button"
                      className="text-teal-500 transition hover:text-teal-400"
                      onClick={() => setError("Password resets are not set up in this demo.")}
                    >
                      Forgot password?
                    </button>
                  </>
                ) : (
                  <p className="text-muted-foreground">Create an account to unlock your dashboard.</p>
                )}
              </div>

              {error && (
                <p className="rounded-lg border border-red-500/50 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>
              )}

              {info && (
                <p className="rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
                  {info}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 py-3 text-base font-semibold text-white shadow-lg transition hover:shadow-xl disabled:opacity-70"
              >
                {mode === "register" ? "Create account" : isSubmitting ? "Signing you in..." : "Sign in"}
              </button>
            </form>

            <p className="text-center text-xs text-muted-foreground">
              By continuing you agree to our{" "}
              <span className="cursor-pointer text-teal-500 hover:underline">Terms</span> and{" "}
              <span className="cursor-pointer text-teal-500 hover:underline">Privacy Policy</span>.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}