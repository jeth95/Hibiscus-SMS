import React, { useState } from "react";

const createEmptyClassRow = () => ({
  className: "",
  courseNumber: "",
  credits: "",
  gradeScale: "Percents Only",
});

export default function AddClassesPanel({
  apiBase = "http://localhost:8080/api",
  resolveGradebookOwner,
  withGradebookQuery,
  onClassesCreated,
  onCancel,
  onErrorNotice,
}) {
  const [rows, setRows] = useState(() =>
    Array.from({ length: 10 }, createEmptyClassRow),
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    const validRows = rows.filter(
      (r) => String(r.className || "").trim() !== "",
    );
    if (validRows.length === 0) {
      onErrorNotice?.({
        title: "Missing Class Name",
        message: "Please enter at least one Class Name before saving.",
      });
      return;
    }

    const gradebookOwner = resolveGradebookOwner
      ? resolveGradebookOwner()
      : "mrwoo";
    setIsSaving(true);

    try {
      const createdCourses = [];
      for (const row of validRows) {
        const rawCredits = String(row.credits ?? "").trim();
        const parsedCredits =
          rawCredits === "" ? 1 : Number.parseInt(rawCredits, 10);
        const safeCredits = Number.isNaN(parsedCredits) ? 1 : parsedCredits;
        const trimmedCode = String(row.courseNumber || "").trim();

        const payload = {
          title: row.className.trim(),
          courseCode: trimmedCode || null,
          credits: safeCredits,
          description: "",
          tenantId: gradebookOwner,
        };

        const url = withGradebookQuery
          ? withGradebookQuery(`${apiBase}/courses`)
          : `${apiBase}/courses`;

        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errJson = await res.json().catch(() => null);
          const errText = !errJson ? await res.text().catch(() => "") : "";
          const detail =
            errJson?.message ||
            errJson?.error ||
            errText ||
            `HTTP ${res.status}: Failed to create class`;
          throw new Error(detail);
        }

        const created = await res.json().catch(() => null);
        createdCourses.push(
          created && typeof created === "object" && created.id
            ? {
                ...payload,
                ...created,
                gradeScale:
                  created.gradeScale || row.gradeScale || "Percents Only",
              }
            : {
                ...payload,
                id: Date.now() + createdCourses.length,
                students: [],
                gradeScale: row.gradeScale || "Percents Only",
              },
        );
      }

      setIsSaving(false);
      setRows(Array.from({ length: 10 }, createEmptyClassRow));
      onClassesCreated?.(createdCourses);
    } catch (err) {
      setIsSaving(false);
      console.error("Error creating class:", err);
      onErrorNotice?.({
        title: "Create Error",
        message: err?.message || "Could not create class.",
      });
    }
  };

  return (
    <div
      style={{
        padding: "22px 28px",
        backgroundColor: "#FFFFFF",
        minHeight: "calc(100vh - 120px)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "18px",
        }}
      >
        <h2
          style={{
            fontSize: "1.25rem",
            color: "#1F2933",
            fontWeight: "500",
            margin: 0,
          }}
        >
          Add Classes To Your Gradebook
        </h2>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            style={{
              backgroundColor: "#F26D3D",
              color: "#FFFFFF",
              border: "none",
              padding: "7px 18px",
              borderRadius: "4px",
              fontWeight: "600",
              cursor: isSaving ? "not-allowed" : "pointer",
              fontSize: "0.88rem",
            }}
          >
            {isSaving ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            onClick={() => {
              setRows(Array.from({ length: 10 }, createEmptyClassRow));
              onCancel?.();
            }}
            style={{
              backgroundColor: "#FFFFFF",
              color: "#374151",
              border: "1px solid #D1D5DB",
              padding: "7px 16px",
              borderRadius: "4px",
              fontWeight: "500",
              cursor: "pointer",
              fontSize: "0.88rem",
            }}
          >
            Cancel
          </button>
        </div>
      </div>

      <div
        style={{
          border: "1px solid #E5E7EB",
          backgroundColor: "#FFFFFF",
          overflowX: "auto",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "0.86rem",
            textAlign: "left",
          }}
        >
          <thead>
            <tr
              style={{
                backgroundColor: "#E5E7EB",
                color: "#374151",
                borderBottom: "1px solid #D1D5DB",
              }}
            >
              <th style={{ padding: "9px 12px", fontWeight: "600", width: "28%" }}>
                Class Name
              </th>
              <th style={{ padding: "9px 12px", fontWeight: "600", width: "14%" }}>
                Course Number
              </th>
              <th style={{ padding: "9px 12px", fontWeight: "600", width: "9%" }}>
                Credits
              </th>
              <th style={{ padding: "9px 12px", fontWeight: "600", width: "16%" }}>
                Grade Scale
              </th>
              <th style={{ padding: "9px 12px", width: "33%" }}></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={idx}
                style={{ borderBottom: "1px solid #E5E7EB", height: "34px" }}
              >
                <td style={{ padding: 0, borderRight: "1px solid #E5E7EB" }}>
                  <input
                    type="text"
                    value={row.className}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRows((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, className: val } : r,
                        ),
                      );
                    }}
                    style={{
                      width: "100%",
                      height: "33px",
                      padding: "4px 10px",
                      border: "none",
                      outline: "none",
                      backgroundColor: idx === 0 ? "#F2F9E6" : "#FFFFFF",
                      fontSize: "0.86rem",
                      boxSizing: "border-box",
                    }}
                  />
                </td>
                <td style={{ padding: 0, borderRight: "1px solid #E5E7EB" }}>
                  <input
                    type="text"
                    value={row.courseNumber}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRows((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, courseNumber: val } : r,
                        ),
                      );
                    }}
                    style={{
                      width: "100%",
                      height: "33px",
                      padding: "4px 10px",
                      border: "none",
                      outline: "none",
                      fontSize: "0.86rem",
                      boxSizing: "border-box",
                    }}
                  />
                </td>
                <td style={{ padding: 0, borderRight: "1px solid #E5E7EB" }}>
                  <input
                    type="number"
                    step="1"
                    value={row.credits}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRows((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, credits: val } : r,
                        ),
                      );
                    }}
                    style={{
                      width: "100%",
                      height: "33px",
                      padding: "4px 10px",
                      border: "none",
                      outline: "none",
                      fontSize: "0.86rem",
                      boxSizing: "border-box",
                    }}
                  />
                </td>
                <td style={{ padding: 0, borderRight: "1px solid #E5E7EB" }}>
                  <select
                    value={row.gradeScale}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRows((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, gradeScale: val } : r,
                        ),
                      );
                    }}
                    style={{
                      width: "100%",
                      height: "33px",
                      padding: "4px 8px",
                      border: "none",
                      outline: "none",
                      backgroundColor: "#FFFFFF",
                      fontSize: "0.85rem",
                      color: "#374151",
                    }}
                  >
                    <option value="Percents Only">Percents Only</option>
                    <option value="Standard Plus Minus">
                      Standard Plus Minus
                    </option>
                    <option value="Standard Letter">Standard Letter</option>
                  </select>
                </td>
                <td style={{ padding: "4px 10px" }}></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginTop: "14px",
        }}
      >
        <button
          type="button"
          onClick={() => setRows((prev) => [...prev, createEmptyClassRow()])}
          style={{
            backgroundColor: "#F3F4F6",
            color: "#6B7280",
            border: "1px solid #E5E7EB",
            padding: "6px 14px",
            borderRadius: "4px",
            fontSize: "0.78rem",
            fontWeight: "600",
            cursor: "pointer",
          }}
        >
          + CLASSES
        </button>
      </div>
    </div>
  );
}