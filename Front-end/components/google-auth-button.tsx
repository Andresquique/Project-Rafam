// Botón oficial de Google Identity Services reutilizable.
// Carga el script una sola vez y mantiene una pila de instancias montadas:
// la última montada es la que recibe la credencial de Google. Así el botón
// de login recupera el control cuando se cierra el modal de registro.
"use client"

import { useEffect, useRef } from "react"

interface GoogleCredentialResponse {
  credential?: string
}

interface GoogleAccountsId {
  initialize: (options: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    auto_select?: boolean
    cancel_on_tap_outside?: boolean
    locale?: string
  }) => void
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: string
      theme?: string
      size?: string
      text?: string
      shape?: string
      logo_alignment?: string
      width?: number
      locale?: string
    },
  ) => void
}

interface GoogleAccounts {
  id: GoogleAccountsId
}

declare global {
  interface Window {
    google?: {
      accounts?: GoogleAccounts
    }
  }
}

const GOOGLE_SCRIPT_ID = "google-identity-services"

type GoogleButtonInstance = {
  initialize: () => void
}

const instances: GoogleButtonInstance[] = []

function activateTopInstance() {
  instances[instances.length - 1]?.initialize()
}

function loadGoogleScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      resolve()
      return
    }

    if (window.google?.accounts?.id) {
      resolve()
      return
    }

    const existingScript = document.getElementById(
      GOOGLE_SCRIPT_ID,
    ) as HTMLScriptElement | null

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(), { once: true })
      existingScript.addEventListener(
        "error",
        () => reject(new Error("No se pudo cargar Google.")),
        { once: true },
      )
      return
    }

    const script = document.createElement("script")
    script.id = GOOGLE_SCRIPT_ID
    script.src = "https://accounts.google.com/gsi/client"
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error("No se pudo cargar Google."))
    document.head.appendChild(script)
  })
}

interface GoogleAuthButtonProps {
  text?: "signin_with" | "signup_with" | "continue_with"
  disabled?: boolean
  onCredential: (credential: string) => void | Promise<void>
  onError?: (message: string) => void
  className?: string
}

export function GoogleAuthButton({
  text = "continue_with",
  disabled = false,
  onCredential,
  onError,
  className = "",
}: GoogleAuthButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const credentialHandlerRef = useRef(onCredential)
  const errorHandlerRef = useRef(onError)

  credentialHandlerRef.current = onCredential
  errorHandlerRef.current = onError

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

    if (!clientId) {
      errorHandlerRef.current?.(
        "Falta configurar NEXT_PUBLIC_GOOGLE_CLIENT_ID para usar Google.",
      )
      return
    }

    let cancelled = false
    let instance: GoogleButtonInstance | null = null

    loadGoogleScript()
      .then(() => {
        if (cancelled) return

        const googleId = window.google?.accounts?.id
        const container = containerRef.current

        if (!googleId || !container) {
          errorHandlerRef.current?.("No se pudo inicializar Google.")
          return
        }

        const initialize = () => {
          googleId.initialize({
            client_id: clientId,
            callback: (response: GoogleCredentialResponse) => {
              if (!response.credential) {
                errorHandlerRef.current?.(
                  "Google no devolvió un token válido.",
                )
                return
              }
              void credentialHandlerRef.current(response.credential)
            },
            auto_select: false,
            cancel_on_tap_outside: true,
            locale: "es",
          })
        }

        instance = { initialize }
        instances.push(instance)

        container.innerHTML = ""
        initialize()
        googleId.renderButton(container, {
          type: "standard",
          theme: "outline",
          size: "large",
          text,
          shape: "pill",
          logo_alignment: "left",
          width: 320,
          locale: "es",
        })
      })
      .catch((error: Error) => {
        if (!cancelled) errorHandlerRef.current?.(error.message)
      })

    return () => {
      cancelled = true
      if (instance) {
        const index = instances.indexOf(instance)
        if (index >= 0) instances.splice(index, 1)
        activateTopInstance()
      }
    }
  }, [text])

  return (
    <div
      ref={containerRef}
      className={`flex min-h-[44px] justify-center ${disabled ? "pointer-events-none opacity-50" : ""} ${className}`}
    />
  )
}
