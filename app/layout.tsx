import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"

import { cn } from "@/lib/utils"

import "./globals.css"

const fontNumeric = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-numeric",
})

const fontBody = Geist({
  subsets: ["latin"],
  variable: "--font-body",
})

const fontDisplay = Geist({
  subsets: ["latin"],
  variable: "--font-display",
})

export const metadata: Metadata = {
  title: "Dify Chat Desk",
  description:
    "Chat with published Dify workflows. Select a Chatflow or Agent, stream replies, and edit graphs in Dify.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        fontDisplay.variable,
        fontBody.variable,
        fontNumeric.variable
      )}
    >
      <body className="flex min-h-full flex-col bg-neutral-50 text-body">
        {children}
      </body>
    </html>
  )
}
