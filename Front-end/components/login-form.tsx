// Formulario de login. Maneja email y contraseña en estado local,
// usa el store de auth para loguearse y después redirige según el rol.
"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuthStore } from "@/stores/auth.store"
import { AuthResponse, UserPayload } from "@/types/auth.types"
import apiClient from "@/api/axios.client"
import { GoogleAuthButton } from "@/components/google-auth-button"

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  // del store saco la acción de login y los estados de carga y error
  const { login, isLoading, error } = useAuthStore()
  // estado propio del botón de Google
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [googleError, setGoogleError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (isGoogleLoading) return

    try {
      await login({ email, password })
      // leo el usuario ya actualizado del store para saber a dónde mandarlo
      const { user } = useAuthStore.getState()
      if (user?.rol === 'admin' || user?.rol === 'Administrador') {
        router.push('/admin')
      } else {
        router.push('/home')
      }
    } catch {
      // error is already set in the store
    }
  }

  async function handleGoogleCredential(credential: string) {
    setGoogleError("")
    setIsGoogleLoading(true)
    let tokenSet = false

    try {
      const {
        data: { access_token },
      } = await apiClient.post<AuthResponse>("/auth/google", {
        idToken: credential,
      })

      // Guardamos el token antes de pedir el perfil para que el interceptor lo use.
      useAuthStore.setState({ accessToken: access_token, isAuthenticated: true })
      tokenSet = true

      const { data: user } = await apiClient.get<UserPayload>("/auth/me")

      useAuthStore.getState().updateAuthData({ access_token, user })

      if (user.rol === "admin" || user.rol === "Administrador") {
        router.push("/admin")
      } else {
        router.push("/home")
      }
    } catch (err: any) {
      if (tokenSet) useAuthStore.getState().logout()
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "No se pudo iniciar sesión con Google."
      setGoogleError(message)
    } finally {
      setIsGoogleLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-sm flex-col gap-5">
      {/* si el store tiene un error lo muestro arriba de todo */}
      {error && (
        <div className="rounded-lg bg-destructive/10 px-4 py-3 text-center text-sm font-semibold text-destructive">
          {error}
        </div>
      )}
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-xl font-bold text-rafam-blue">
          Mail
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nombre@mail.com"
          required
          className="w-full rounded-full border-2 border-rafam-blue bg-card px-5 py-2.5 text-base text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-rafam-blue/40"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-xl font-bold text-rafam-blue">
          Contraseña
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="********"
          required
          className="w-full rounded-full border-2 border-rafam-blue bg-card px-5 py-2.5 text-base text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-rafam-blue/40"
        />
      </div>

      {/* mientras carga deshabilito el botón para que no se mande dos veces */}
      <button
        type="submit"
        disabled={isLoading || isGoogleLoading}
        className="mx-auto mt-2 rounded-lg bg-rafam-blue px-10 py-3 text-lg font-bold text-primary-foreground transition-colors hover:bg-rafam-blue-dark focus:outline-none focus:ring-2 focus:ring-rafam-blue/40 disabled:opacity-50"
      >
        {isLoading ? "Ingresando..." : "Ingresar"}
      </button>

      <div className="mt-2">
        <div className="mb-4 flex items-center gap-4">
          <div className="h-px flex-1 bg-rafam-blue/20" />
          <span className="text-sm font-semibold text-rafam-blue/70">o</span>
          <div className="h-px flex-1 bg-rafam-blue/20" />
        </div>
        <p className="mb-3 text-center text-sm font-semibold text-rafam-blue/70">
          O ingresá con Google
        </p>
        <GoogleAuthButton
          text="signin_with"
          disabled={isLoading || isGoogleLoading}
          onCredential={handleGoogleCredential}
          onError={setGoogleError}
        />
        {isGoogleLoading && (
          <p className="mt-2 text-center text-sm text-rafam-blue/70">
            Conectando con Google...
          </p>
        )}
        {googleError && (
          <p className="mt-2 text-center text-sm italic text-red-500">
            {googleError}
          </p>
        )}
      </div>
    </form>
  )
}
