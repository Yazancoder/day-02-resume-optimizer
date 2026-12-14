"use client"

import * as React from "react"
import { Eye, EyeOff, KeyRound, Settings, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

export const CUSTOM_API_KEY_STORAGE_KEY = "ats_custom_gemini_api_key"

interface ApiKeyDialogProps {
  customApiKey: string
  onSaveKey: (key: string) => void
}

export function ApiKeyDialog({ customApiKey, onSaveKey }: ApiKeyDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState(customApiKey)
  const [showKey, setShowKey] = React.useState(false)

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (nextOpen) {
      setDraft(customApiKey)
      setShowKey(false)
    }
  }

  const hasSavedKey = customApiKey.trim().length > 0

  function handleSave(event: React.FormEvent) {
    event.preventDefault()
    onSaveKey(draft.trim())
    setOpen(false)
  }

  function handleClear() {
    setDraft("")
    onSaveKey("")
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="API Key Settings"
            title="Custom Gemini API Key"
            className="relative shrink-0 rounded-xl border border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100"
          />
        }
      >
        <Settings className="size-4" />
        {hasSavedKey && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-zinc-950"
          />
        )}
      </DialogTrigger>

      <DialogContent className="border-zinc-800 bg-zinc-900 text-zinc-100 ring-zinc-800 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-zinc-50">
            <KeyRound className="size-4 text-cyan-400" />
            Custom Gemini API Key
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-zinc-400">
            Optional: Enter your own free{" "}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-400 underline-offset-4 hover:underline"
            >
              Google AI Studio
            </a>{" "}
            key to override the server default. Stored only in your
            browser&apos;s <code className="text-zinc-300">localStorage</code>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="relative">
            <Input
              type={showKey ? "text" : "password"}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="AIza..."
              autoComplete="off"
              className="h-10 border-zinc-700 bg-zinc-950 pr-10 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus-visible:border-cyan-500 focus-visible:ring-cyan-500/20"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? "Hide API key" : "Show API key"}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
            >
              {showKey ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>

          <DialogFooter className="border-zinc-800 bg-zinc-950/60">
            {hasSavedKey && (
              <Button
                type="button"
                variant="ghost"
                onClick={handleClear}
                className="text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 sm:mr-auto"
              >
                <Trash2 className="size-3.5" />
                Remove Key
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-cyan-500 font-medium text-zinc-950 hover:bg-cyan-400"
            >
              Save Key
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
