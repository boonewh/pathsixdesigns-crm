import { useEffect, useState } from "react";
import { CalendarPlus, MoreVertical } from "lucide-react";
import { Interaction } from "@/types";
import { apiFetch } from "@/lib/api";
import InteractionForm from "@/components/ui/InteractionsForm";
import { INTERACTION_TYPE_LABELS } from "@/schemas/interactionSchemas";
import InteractionModal from "@/components/ui/InteractionModal";
import CompleteInteractionModal from "@/components/ui/CompleteInteractionModal";
import PaginationControls from "@/components/ui/PaginationControls";
import { usePagination } from "@/hooks/usePreferences";
import { generateGoogleCalendarUrl, generateOutlookComUrl } from "@/lib/calendarUtils";
import { type InteractionCreateInput } from "@/schemas/interactionSchemas";
import { useCRMConfig } from "@/config/crmConfig";
import { Button } from "@/components/ui/button";

type EntityType = "lead" | "client" | "project"; // NEW: Add project support

type Props = {
  token: string;
  entityType: EntityType; // NEW: Update to use EntityType
  entityId: number;
  initialInteractions: Interaction[];
  embedded?: boolean;
  onCount?: (count: number) => void;
};

export default function EntityInteractions({
  token,
  entityType,
  entityId,
  initialInteractions,
  embedded = false,
  onCount,
}: Props) {
  const config = useCRMConfig();
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [selectedInteraction, setSelectedInteraction] = useState<Interaction | null>(null);
  const [completingInteraction, setCompletingInteraction] = useState<Interaction | null>(null);
  const [editDefaultValues, setEditDefaultValues] = useState<Partial<InteractionCreateInput> | undefined>(undefined);

  // Use pagination hook with entity-specific key
  const {
    perPage,
    sortOrder,
    currentPage,
    setCurrentPage,
    updatePerPage,
    updateSortOrder,
  } = usePagination(`${entityType}_interactions`);

  useEffect(() => {
    onCount?.(total);
  }, [total, onCount]);

  const resetForm = () => {
    setEditDefaultValues(undefined);
  };

  const fetchInteractions = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(
        `/interactions/?${entityType}_id=${entityId}&page=${currentPage}&per_page=${perPage}&sort=${sortOrder}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        const data = await res.json();
        setInteractions(data.interactions || []);
        setTotal(data.total || 0);
      }
    } catch (error) {
      console.error("Failed to fetch interactions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (data: InteractionCreateInput) => {
    const method = editingId ? "PUT" : "POST";
    const url = editingId ? `/interactions/${editingId}` : "/interactions/";

    const res = await apiFetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...data,
        [`${entityType}_id`]: entityId, // Dynamically set the entity ID field
      }),
    });

    if (res.ok) {
      const { id: createdId } = await res.json();

      // Refresh the interactions list
      await fetchInteractions();

      // If we created a new interaction, try to select it
      if (!editingId && createdId) {
        const fetchRes = await apiFetch(
          `/interactions/?${entityType}_id=${entityId}&page=${currentPage}&per_page=${perPage}&sort=${sortOrder}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (fetchRes.ok) {
          const allInteractions = await fetchRes.json();
          const created = allInteractions.interactions?.find((i: Interaction) => i.id === createdId);
          setSelectedInteraction(created || null);
        }
      }

      resetForm();
      setShowForm(false);
      setEditingId(null);
    } else {
      alert("Failed to save interaction");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this interaction?")) return;

    const res = await apiFetch(`/interactions/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      await fetchInteractions();
    } else {
      alert("Failed to delete interaction.");
    }
  };

  const markAsComplete = async (id: number) => {
    const res = await apiFetch(`/interactions/${id}/complete`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      await fetchInteractions();
    } else {
      alert("Failed to mark interaction as completed.");
    }
  };

  // Load interactions when pagination changes
  useEffect(() => {
    fetchInteractions();
  }, [entityType, entityId, currentPage, perPage, sortOrder, token]);

  // Initialize with initial interactions on first load
  useEffect(() => {
    if (initialInteractions.length > 0) {
      setInteractions(initialInteractions);
      setTotal(initialInteractions.length);
    }
  }, [initialInteractions]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const menu = document.getElementById("kabob-menu");
      if (menu && !menu.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // NEW: Generate entity display name
  const getEntityDisplayName = () => {
    switch (entityType) {
      case "client":
        return config.labels.client;
      case "lead":
        return "Lead";
      case "project":
        return "Project";
      default:
        return "Entity";
    }
  };

  // embedded: render open, without the collapsible box (used inside record tabs)
  const content = (
    <>

      <div className="p-4 space-y-4">
        {showForm && (
          <InteractionForm
            key={editingId ?? "new"}
            defaultValues={editDefaultValues}
            onSubmit={handleSubmit}
            onCancel={() => {
              setShowForm(false);
              setEditingId(null);
              resetForm();
            }}
            isEditing={editingId !== null}
          />
        )}

        {!showForm && (
          <Button
            onClick={() => {
              setShowForm(true);
              setEditingId(null);
              resetForm();
            }}
            size="sm"
          >
            Add Interaction
          </Button>
        )}

        {/* Pagination Controls at top */}
        {total > 0 && (
          <PaginationControls
            currentPage={currentPage}
            perPage={perPage}
            total={total}
            sortOrder={sortOrder}
            onPageChange={setCurrentPage}
            onPerPageChange={updatePerPage}
            onSortOrderChange={updateSortOrder}
            entityName="interactions"
            perPageOptions={[5, 10, 20]}
            className="border-b pb-4"
          />
        )}

        {/* Content */}
        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : (
          <ul className="space-y-2">
            {interactions.map((i) => (
              <li
                key={i.id}
                className="relative border border-gray-300 p-4 rounded bg-white shadow-sm cursor-pointer"
                onClick={() => setSelectedInteraction(i)}
              >
                <p className="text-sm text-gray-700">
                  <strong>
                    {i.contact_date
                      ? new Date(i.contact_date).toLocaleString()
                      : "Missing date"}
                  </strong>
                </p>

                {i.interaction_type && (
                  <span className="inline-block mt-1 mr-1 text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                    {INTERACTION_TYPE_LABELS[i.interaction_type]}
                  </span>
                )}

                {i.summary && (
                  <p className="text-sm font-medium text-gray-800 mt-1">{i.summary}</p>
                )}

                {i.followup_status === "completed" && (
                  <span className="inline-block mt-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                    Completed
                  </span>
                )}

                {i.notes && <p className="text-xs text-gray-500 mt-1">{i.notes}</p>}

                {i.follow_up && (
                  <p className="text-xs text-blue-600 mt-1">
                    Follow-up: {new Date(i.follow_up).toLocaleDateString()}
                  </p>
                )}

                {i.outcome && (
                  <p className="text-xs text-gray-700 mt-1">
                    <strong>Next Step:</strong> {i.outcome}
                  </p>
                )}

                <div className="absolute top-2 right-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(openMenuId === i.id ? null : i.id);
                    }}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <MoreVertical size={16} />
                  </button>

                  {openMenuId === i.id && (
                    <div id="kabob-menu" className="absolute right-0 mt-2 w-24 bg-white border rounded shadow-md z-50">
                      <button
                        className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditDefaultValues({
                            contact_date: i.contact_date,
                            summary: i.summary,
                            outcome: i.outcome ?? "",
                            notes: i.notes ?? "",
                            follow_up: i.follow_up ?? undefined,
                            followup_status: (i.followup_status as "pending" | "contacted" | "rescheduled" | "completed") ?? "pending",
                            interaction_type: i.interaction_type ?? "",
                          });
                          setShowForm(true);
                          setEditingId(i.id);
                          setOpenMenuId(null);
                        }}
                      >
                        Edit
                      </button>
                      {(i.followup_status !== "completed") && (
                        <button
                          className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCompletingInteraction(i);
                            setOpenMenuId(null);
                          }}
                        >
                          Mark Complete
                        </button>
                      )}
                      <button
                        className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(i.id);
                          setOpenMenuId(null);
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}

            {interactions.length === 0 && !loading && (
              <li className="text-center py-8 text-gray-500">
                No interactions found.
              </li>
            )}
          </ul>
        )}

        {/* Pagination Controls at bottom */}
        {total > perPage && (
          <PaginationControls
            currentPage={currentPage}
            perPage={perPage}
            total={total}
            sortOrder={sortOrder}
            onPageChange={setCurrentPage}
            onPerPageChange={updatePerPage}
            onSortOrderChange={updateSortOrder}
            entityName="interactions"
            perPageOptions={[5, 10, 20]}
            className="border-t pt-4"
          />
        )}

        {completingInteraction && (
          <CompleteInteractionModal
            interaction={completingInteraction}
            token={token}
            onSuccess={() => {
              setCompletingInteraction(null);
              fetchInteractions();
            }}
            onCancel={() => setCompletingInteraction(null)}
          />
        )}

        {selectedInteraction && (
          <InteractionModal
            title={`${getEntityDisplayName()} Interaction`}
            date={new Date(selectedInteraction.contact_date).toLocaleString()}
            outcome={selectedInteraction.outcome}
            summary={selectedInteraction.summary}
            notes={selectedInteraction.notes}
            contact_person={selectedInteraction.contact_person}
            email={selectedInteraction.email}
            phone={selectedInteraction.phone}
            phone_label={selectedInteraction.phone_label}
            secondary_phone={selectedInteraction.secondary_phone}
            secondary_phone_label={selectedInteraction.secondary_phone_label}
            profile_link={selectedInteraction.profile_link}
            onClose={() => setSelectedInteraction(null)}
            onMarkComplete={
              selectedInteraction.followup_status !== "completed"
                ? () => {
                    markAsComplete(selectedInteraction.id);
                    setSelectedInteraction(null);
                  }
                : undefined
            }
            calendarLink={
              selectedInteraction.follow_up
                ? generateGoogleCalendarUrl(selectedInteraction)
                : undefined
            }
            outlookLink={selectedInteraction.follow_up ? generateOutlookComUrl(selectedInteraction) : undefined}
            icsPath={`/interactions/${selectedInteraction.id}/calendar.ics`}
            icsFilename={`interaction-${selectedInteraction.id}.ics`}
          />
        )}
      </div>
    </>
  );

  if (embedded) return content;

  return (
    <details className="bg-white rounded shadow-sm border">
      <summary className="cursor-pointer px-4 py-2 font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-t flex items-center gap-2">
        <CalendarPlus size={16} /> Interactions ({total})
      </summary>
      {content}
    </details>
  );
}
