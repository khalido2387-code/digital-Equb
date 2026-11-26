"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  Send,
} from "lucide-react";
import { submitPaymentAction } from "@/actions/payment.actions";
import { formatEtb } from "@/lib/equb-math";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export interface InstallmentOption {
  number: number;
  dueAtIso: string;
  status: "open" | "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  estimatedPenalty: number;
}

interface PayFormProps {
  equbId: string;
  equbName: string;
  roundId: string;
  roundNumber: number;
  baseAmount: number;
  paymentInstructions: string;
  installments: InstallmentOption[];
}

/**
 * Compresses large phone screenshots down to ~150-300 KB JPEG in the browser
 * before sending to /api/upload.
 */
async function compressImage(file: File): Promise<File> {
  if (file.size <= 350 * 1024) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(
            new File([blob], "receipt.jpg", {
              type: "image/jpeg",
            })
          );
        },
        "image/jpeg",
        0.78
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export function PayForm({
  equbId,
  equbName,
  roundId,
  roundNumber,
  baseAmount,
  paymentInstructions,
  installments,
}: PayFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);

  const firstPayable = installments.find(
    (i) => i.status === "open" || i.status === "rejected"
  );

  const [selectedInstallment, setSelectedInstallment] = useState<number>(
    firstPayable?.number ?? 1
  );
  const [paymentMethod, setPaymentMethod] = useState<
    "telebirr" | "cbe" | "bank_transfer"
  >("telebirr");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  const activeInst =
    installments.find((i) => i.number === selectedInstallment) ??
    installments[0];
  const penalty = activeInst?.estimatedPenalty ?? 0;
  const totalDue = baseAmount + penalty;

  function handleCopyAccount() {
    navigator.clipboard.writeText(paymentInstructions);
    setCopied(true);
    toast.success("Account details copied!");
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const compressed = await compressImage(file);
      const formData = new FormData();
      formData.append("file", compressed);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? "Upload failed.");
        return;
      }

      setReceiptUrl(data.url);
      toast.success("Receipt uploaded!");
    } catch {
      toast.error("Network error uploading screenshot.");
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await submitPaymentAction({
        equbId,
        roundId,
        installmentNumber: selectedInstallment,
        paymentMethod,
        referenceNumber,
        receiptUrl: receiptUrl || undefined,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success("Receipt submitted! Waiting for Sebsabi approval.");
      router.push(`/equb/${equbId}`);
      router.refresh();
    });
  }

  return (
    <main className="mx-auto max-w-lg space-y-5 p-4 pb-16">
      <header className="flex items-center justify-between">
        <Button
          render={<Link href={`/equb/${equbId}`} />}
          nativeButton={false}
          variant="ghost"
          size="sm"
          className="-ml-2"
        >
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to Board
        </Button>
        <Badge variant="outline">Round #{roundNumber}</Badge>
      </header>

      <div>
        <h1 className="text-xl font-bold">Submit Payment Receipt</h1>
        <p className="text-xs text-muted-foreground">{equbName}</p>
      </div>

      {/* Step 1: Transfer Instructions */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">1. Transfer Directly to Sebsabi</CardTitle>
            <Button size="sm" variant="outline" onClick={handleCopyAccount}>
              {copied ? (
                <Check className="mr-1 h-3.5 w-3.5" />
              ) : (
                <Copy className="mr-1 h-3.5 w-3.5" />
              )}
              Copy
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="whitespace-pre-wrap rounded-md border bg-muted/40 p-3 text-sm">
            {paymentInstructions}
          </p>

          <div className="flex items-center justify-between rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm">
            <span>Total to Transfer</span>
            <strong className="text-base text-primary">
              {formatEtb(totalDue)}
            </strong>
          </div>

          {penalty > 0 && (
            <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-amber-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Includes <strong>{formatEtb(penalty)}</strong> late penalty
                (Qitat) based on this Equb&apos;s rules.
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Proof Submission */}
      {!firstPayable ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-sm font-medium text-emerald-400">
              All installments for Round #{roundNumber} are submitted or verified!
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">2. Upload Payment Proof</CardTitle>
            <CardDescription>
              Your Sebsabi will receive a Telegram alert to verify your receipt.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Installment Picker (shown only when contributionsPerRound > 1) */}
              {installments.length > 1 && (
                <div className="space-y-2">
                  <Label>Select Installment</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {installments.map((inst) => {
                      const disabled =
                        inst.status === "approved" || inst.status === "pending";
                      const isSelected = inst.number === selectedInstallment;
                      return (
                        <button
                          key={inst.number}
                          type="button"
                          disabled={disabled}
                          onClick={() => setSelectedInstallment(inst.number)}
                          className={`rounded-md border px-2 py-2 text-xs font-medium transition ${
                            disabled
                              ? "cursor-not-allowed border-border/50 bg-muted/30 text-muted-foreground opacity-60"
                              : isSelected
                                ? "border-primary bg-primary/15 text-primary"
                                : "border-border bg-background hover:bg-muted"
                          }`}
                        >
                          #{inst.number}
                          <span className="block text-[10px]">
                            {inst.status === "approved"
                              ? "Paid"
                              : inst.status === "pending"
                                ? "Pending"
                                : inst.status === "rejected"
                                  ? "Retry"
                                  : "Due"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeInst?.status === "rejected" && activeInst.rejectionReason && (
                <div className="rounded-md border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                  <strong>Previous receipt rejected:</strong>{" "}
                  {activeInst.rejectionReason}
                </div>
              )}

              {/* Payment Method Selector */}
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "telebirr", label: "Telebirr" },
                      { id: "cbe", label: "CBE" },
                      { id: "bank_transfer", label: "Other Bank" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`rounded-md border py-2 text-xs font-medium transition ${
                        paymentMethod === m.id
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reference Number */}
              <div className="space-y-1.5">
                <Label htmlFor="ref-num">Transaction Reference Number</Label>
                <Input
                  id="ref-num"
                  placeholder="e.g. FT26330ABC123 or Telebirr Ref"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  required
                />
                <p className="text-[11px] text-muted-foreground">
                  Duplicate transaction IDs are automatically blocked.
                </p>
              </div>

              {/* Screenshot Upload */}
              <div className="space-y-2">
                <Label htmlFor="receipt-file">Receipt Screenshot (Recommended)</Label>
                <label
                  htmlFor="receipt-file"
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 p-4 text-center transition hover:bg-muted/40"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      <span className="text-xs text-muted-foreground">
                        Compressing &amp; uploading...
                      </span>
                    </>
                  ) : receiptUrl ? (
                    <div className="w-full space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={receiptUrl}
                        alt="Uploaded receipt preview"
                        className="mx-auto max-h-48 rounded-md object-contain"
                      />
                      <span className="block text-xs text-primary">
                        Screenshot attached · Tap to replace
                      </span>
                    </div>
                  ) : (
                    <>
                      <ImagePlus className="h-5 w-5 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">
                        Tap to attach Telebirr / CBE screenshot
                      </span>
                    </>
                  )}
                </label>
                <input
                  id="receipt-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              <Button
                type="submit"
                disabled={isPending || uploading}
                className="w-full"
              >
                <Send className="mr-2 h-4 w-4" />
                {isPending ? "Submitting..." : "Submit for Sebsabi Approval"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </main>
  );
}