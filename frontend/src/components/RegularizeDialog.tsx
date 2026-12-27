import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { istInputToMs, msToIstInput } from "../lib/ist";
import { ALL_STATUSES, STATUS_META, isPresenceStatus } from "../lib/status";
import type { AttendanceRecord, RegularizeRequest, Status } from "../lib/types";
import { useToast } from "./ui/Toast";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";
import { Input, Label, Select, Textarea } from "./ui/Input";

/**
 * Regularize (manually correct) an attendance day.
 * Sends PATCH /attendance/{emp_code}/{date} — the API appends an audit history entry.
 */
export function RegularizeDialog({
  record,
  open,
  onClose,
  onDone,
}: {
  record: AttendanceRecord | null;
  open: boolean;
  onClose: () => void;
  onDone?: (updated: AttendanceRecord) => void;
}) {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<Status>("PRESENT");
  const [punchIn, setPunchIn] = useState("");
  const [punchOut, setPunchOut] = useState("");
  const [reason, setReason] = useState("");
  const [regularizedBy, setRegularizedBy] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !record) return;
    setStatus(record.status);
    setPunchIn(msToIstInput(record.punch_in));
    setPunchOut(msToIstInput(record.punch_out));
    setReason("");
    setError(null);
    setRegularizedBy((prev) => prev || session?.name || "HR Admin");
  }, [open, record, session?.name]);

  const presence = isPresenceStatus(status);

  const mutation = useMutation({
    mutationFn: (body: RegularizeRequest) => {
      if (!record) throw new Error("No record selected");
      return api.regularize(record.emp_code, record.date, body);
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      toast({
        tone: "success",
        title: "Attendance regularized",
        description: `${updated.emp_code} · ${updated.date} — audit entry recorded`,
      });
      onDone?.(updated);
      onClose();
    },
    onError: (err) => setError(err.message),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!record) return;
    if (reason.trim().length < 5) {
      setError("Reason must be at least 5 characters (API rule).");
      return;
    }
    if (!regularizedBy.trim()) {
      setError("Regularized by is required.");
      return;
    }
    const body: RegularizeRequest = {
      reason: reason.trim(),
      regularized_by: regularizedBy.trim(),
    };
    if (status !== record.status) body.status = status;
    if (presence) {
      const inMs = istInputToMs(punchIn);
      if (inMs == null) {
        setError("Punch in time is required for a presence status (PRESENT / WFH / ON_DUTY).");
        return;
      }
      body.punch_in = inMs;
      if (punchOut) {
        const outMs = istInputToMs(punchOut);
        if (outMs == null) {
          setError("Punch out time is invalid.");
          return;
        }
        body.punch_out = outMs;
      }
    }
    mutation.mutate(body);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Regularize attendance"
      description={
        record ? `${record.emp_code} · ${record.date} — changes are audit-logged` : undefined
      }
      size="lg"
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="reg-status" hint="PRESENT · WFH · ON_DUTY · ABSENT · LEAVE">
              Status
            </Label>
            <Select
              id="reg-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as Status)}
            >
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="reg-by">Regularized by</Label>
            <Input
              id="reg-by"
              placeholder="e.g. HR Admin"
              value={regularizedBy}
              onChange={(e) => setRegularizedBy(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="reg-in" hint={presence ? "IST time" : "Not allowed for ABSENT/LEAVE"}>
              Punch in
            </Label>
            <Input
              id="reg-in"
              type="datetime-local"
              value={punchIn}
              disabled={!presence}
              onChange={(e) => setPunchIn(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="reg-out" hint="Optional">
              Punch out
            </Label>
            <Input
              id="reg-out"
              type="datetime-local"
              value={punchOut}
              disabled={!presence}
              onChange={(e) => setPunchOut(e.target.value)}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="reg-reason" hint="5–200 characters">
            Reason
          </Label>
          <Textarea
            id="reg-reason"
            placeholder="e.g. Forgot to punch out — verified with manager"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
          >
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Saving…" : "Save correction"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
