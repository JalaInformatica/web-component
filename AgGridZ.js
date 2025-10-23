// INSTRUCTION TO USE

// END INSTRUCTION TO USE

function getNextEditableCell(api, column, rowIndex) {
    const allColumns = api.getAllDisplayedColumns();
    const rowCount = api.getDisplayedRowCount();

    let currentColIndex = allColumns.findIndex(col => col.getColId() === column.getColId());

    for (let r = rowIndex; r < rowCount; r++) {
        for (let c = currentColIndex + 1; c < allColumns.length; c++) {
            const nextColumn = allColumns[c];
            const colId = nextColumn.getColId();

            if (nextColumn && colId !== 'check' && nextColumn.colDef.editable) {
                return {
                    rowIndex: r,
                    colKey: colId,
                };
            }
        }
        currentColIndex = -1; 
    }

    return null; 
}

class GridColumn {
    constructor(field, headerName, width = 100, options = {}) {
        this.field = field;
        this.headerName = headerName;
        this.width = width;
        Object.assign(this, options);
    }
}

class GroupColumn {
    constructor(field, headerName, children = [], options = {}){
        this.field = field,
        this.headerName = headerName;
        this.children = children;
        Object.assign(this, options);
    }
}

class IndexColumn {
    constructor(field = "NO", headerName = "No", options = {}, autoIncrement = true) {
        this.field = field;
        this.headerName = headerName;
        this.width = 10;
        this.editable = false;
        this.autoIncrement = autoIncrement;
        this.valueGetter = (params) => {
            if (!params.node.rowPinned && !autoIncrement) {
                // If NO exists in data, use it. Else fallback to auto-index.
                const customNo = params.data?.[this.field];
                return (customNo !== undefined && customNo !== null) ? customNo : (params.node.rowIndex + 1);
            } else {
                return params.data?.[this.field] ?? '';
            }
        };
        Object.assign(this, options);
    }
}

class PopupMenu {
    constructor(items = []) {
        this.menu = document.createElement('div');
        this.menu.className = 'popup-menu';
        this.menu.style.position = 'absolute';
        this.menu.style.background = '#fff';
        this.menu.style.border = '1px solid #ccc';
        this.menu.style.padding = '5px';
        this.menu.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
        this.menu.style.zIndex = 1000;

        this.outsideClickHandler = (e) => {
            if (!this.menu.contains(e.target)) {
                this.destroy();
            }
        };
        items.forEach((item)=>{
            this.menu.appendChild(item.getElement());
        });
    }

    show(event) {
        // Remove existing popups
        document.querySelectorAll('.popup-menu').forEach(el => el.remove());

        // Position menu
        this.menu.style.top = `${event.clientY}px`;
        this.menu.style.left = `${event.clientX}px`;

        // Append to DOM
        document.body.appendChild(this.menu);

        // Defer binding to avoid immediate removal from same click
        setTimeout(() => {
            document.addEventListener('click', this.outsideClickHandler);
        }, 0);
    }

    destroy() {
        this.menu.remove();
        document.removeEventListener('click', this.outsideClickHandler);
    }
}


class PopupItem {
    constructor(label, onClick) {
        this.element = document.createElement('div');
        this.element.textContent = label;
        this.element.style.padding = '4px 10px';
        this.element.style.cursor = 'pointer';
        this.element.addEventListener('click', onClick);
    }

    getElement() {
        return this.element;
    }
}

class ActionButton {
    constructor(iconHTML = "", onClick = (params) => {}, hide = (params) => false) {
        this.iconHTML = iconHTML;
        this.hide = hide;
        this.onClick = onClick;
    }
}

class ActionColumn {
    constructor(actions = [], width = 100, field="ACTION", headerName = "Aksi") {
        this.field = field;
        this.headerName = headerName;
        this.width = width;
        this.editable = false;
        this.cellStyle = {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '8px'
        };
        this.cellRenderer = (params) => {
            const actionDiv = document.createElement('div');
            actionDiv.style.display = 'flex';
            actionDiv.style.alignItems = 'center';
            actionDiv.style.justifyContent = 'center';
            actionDiv.style.gap = '8px';

            actions.forEach(action => {
                if (!action.hide(params)) {
                    const button = document.createElement('button');
                    button.classList.add('action-button', 'btn', 'btn-sm');

                    button.innerHTML = action.iconHTML;

                    button.addEventListener('click', () => {
                        action.onClick(params);
                    });

                    actionDiv.appendChild(button);
                }
            });

            return actionDiv;
        };
    }
}




class DeleteColumn {
    constructor(onDelete = (params)=>{}, enabled = (params) => true) {
        this.field = 'delete'; 
        this.headerName = 'Delete';
        this.width = 50;
        this.cellRenderer = (params) => this.deleteRenderer(params);
        this.editable = false,
        this.headerClass = "center-header";
        this.cellStyle = {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center'
          };  
        this.enabled = enabled;
        this.onDelete = onDelete;
    }

    deleteRenderer(params) {
        if (!this.enabled(params) || params.node.rowPinned) {
            return document.createElement('span');
        }
        const deleteIcon = document.createElement('span');
        deleteIcon.classList.add('fa', 'fa-trash', 'fa-solid');
        deleteIcon.style.cursor = 'pointer';
        
        deleteIcon.addEventListener('click', () => {
            this.onDelete(params);
        });

        return deleteIcon;
    }
}

class ExpandingColumn {
    constructor(field, headerName, width = 100,  gridComponent, options = {},) {
        this.field = field;
        this.headerName = headerName;
        this.width = width;

        this.cellRenderer = (params) => {
            const indentLevel = params.data.level || 0;
            const indentPixels = indentLevel * 16;

            const wrapper = document.createElement("div");
            wrapper.style.display = "flex";
            wrapper.style.cursor = "pointer";
            wrapper.style.alignItems = "center";
            wrapper.style.paddingLeft = `${indentPixels}px`;
            wrapper.style.minHeight = "20px"; // ✅ ensures vertical centering when empty

            const arrowWrapper = document.createElement("div");
            arrowWrapper.style.display = "flex";
            arrowWrapper.style.alignItems = "center";
            arrowWrapper.style.justifyContent = "center";
            arrowWrapper.style.width = "12px"; // ✅ reserve consistent width space

            const arrow = document.createElement("i");
            arrow.className = "fa-solid fa-xs";
            arrow.style.marginRight = "6px";

            const hasChildren = params.data.CHILDREN && params.data.CHILDREN.length > 0;
            if (hasChildren) {
                arrow.classList.add(params.data.expanded ? "fa-minus" : "fa-plus");
            }

            arrowWrapper.appendChild(arrow);

            const text = document.createElement("div");
            text.textContent = params.value || ""; // ✅ handles empty safely
            text.style.flex = "1";
            text.style.lineHeight = "1.4"; // ✅ consistent vertical feel

            wrapper.appendChild(arrowWrapper);
            wrapper.appendChild(text);

            return wrapper;
        };

        this.isEditable = false;


        this.onCellClicked = (params)=>{
            const clickedRow = params.data;
            const original = gridComponent.rowMap?.get(clickedRow._nodeId);

            if (original && original.CHILDREN) {
            original.expanded = !original.expanded;
            if (!original.expanded) {
                gridComponent.collapseAllChildren(original);
            }
                gridComponent.updateVisibleData(params, gridComponent);
            }
        }

        Object.assign(this, options);
    }
}

class CustomDateEditor {
    init(params) {
        this.params = params;

        // Create an input field
        this.eInput = document.createElement("input");
        this.eInput.type = "date";
        this.eInput.classList.add("ag-input");
        this.eInput.style.width = "100%";

        // Convert the input date to avoid timezone shifts
        if (params.value) {
            const date = new Date(params.value + "T00:00:00Z"); // Force UTC
            this.eInput.value = isNaN(date) ? "" : date.toISOString().split("T")[0];
        }
    }

    getGui() {
        return this.eInput;
    }

    afterGuiAttached() {
        this.eInput.focus();
    }

    getValue() {
        if (!this.eInput.value) return null;

        // Parse the date as UTC to avoid timezone shifts
        const date = new Date(this.eInput.value + "T00:00:00Z");
        return isNaN(date) ? null : date.toISOString().split("T")[0]; // Always store in "YYYY-MM-DD"
    }
}



class DateColumn {
    constructor(field, headerName, width = 100, options = {}) {
        this.field = field;
        this.headerName = headerName;
        this.width = width;
        this.cellEditor = CustomDateEditor;
        this.headerClass = "left-header";

        // Get value from data and normalize to YYYY/MM/DD
        this.valueGetter = (params) => {
            const value = params.data[field];
            if (!value) return "";

            const date = new Date(value);
            if (isNaN(date)) return value;

            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");

            return `${year}/${month}/${day}`; // stored format
        };

        // Store new value in YYYY/MM/DD format
        this.valueSetter = (params) => {
            const newValue = params.newValue;
            if (!newValue) return false;

            const parts = newValue.split("/");
            if (parts.length !== 3) return false;

            const year = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1; // month is 0-based
            const day = parseInt(parts[2], 10);

            const date = new Date(year, month, day);
            if (isNaN(date)) return false;

            const y = date.getFullYear();
            const m = String(date.getMonth() + 1).padStart(2, "0");
            const d = String(date.getDate()).padStart(2, "0");

            params.data[field] = `${y}/${m}/${d}`;
            return true;
        };

        // Display value as DD/MM/YYYY in the UI
        this.valueFormatter = (params) => {
            const value = params.value;
            if (!value) return "";

            const parts = value.split("/");
            if (parts.length !== 3) return value;

            const [year, month, day] = parts;
            return `${day}/${month}/${year}`;
        };

        Object.assign(this, options);
    }
}

// -----------------------------
// DateTimeEditor
// -----------------------------
class DateTimeEditor {
    init(params) {
        this.params = params;

        this.eInput = document.createElement("input");
        this.eInput.type = "datetime-local";
        this.eInput.classList.add("ag-input");
        this.eInput.style.width = "100%";

        if (params.value) {
            const date = new Date(params.value);
            if (!isNaN(date)) {
                this.eInput.value = this.dateToInputValue(date);
            }
        }
    }

    // For input type datetime-local: YYYY-MM-DDTHH:mm
    dateToInputValue(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        const h = String(date.getHours()).padStart(2, '0');
        const min = String(date.getMinutes()).padStart(2, '0');

        return `${y}-${m}-${d}T${h}:${min}`;
    }

    getGui() {
        return this.eInput;
    }

    afterGuiAttached() {
        this.eInput.focus();
    }

    getValue() {
        const value = this.eInput.value;
        if (!value) return null;

        const [datePart, timePart] = value.split("T");
        return `${datePart} ${timePart}`;
    }
}


// -----------------------------
// DateTimeColumn
// -----------------------------
class DateTimeColumn {
    constructor(field, headerName, width = 160, options = {}) {
        this.field = field;
        this.headerName = headerName;
        this.width = width;
        this.cellEditor = DateTimeEditor;
        this.headerClass = "left-header";

        this.valueGetter = (params) => {
            const raw = params.data[field];
            return raw ?? ""; // Always return string (SQL-style datetime string)
        };

        this.valueSetter = (params) => {
            const newValue = params.newValue;
            if (!newValue || typeof newValue !== "string") return false;

            const parsed = new Date(newValue);
            if (isNaN(parsed)) return false;

            params.data[field] = newValue; // Store as string, not Date
            return true;
        };

        this.valueFormatter = (params) => {
            const value = params.value;
            if (!value || typeof value !== "string") return "";

            const date = new Date(value);
            if (isNaN(date)) return value;

            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = date.getFullYear();
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');

            return `${day}/${month}/${year} ${hours}:${minutes}`;
        };

        Object.assign(this, options);
    }
}

class TimeEditor {
    init(params) {
        this.params = params;
        console.log(params);
    
        const baseDate = params?.baseDate(params) || new Date();
        console.log(baseDate)
        let parsedBaseDate = new Date(baseDate);
        console.log(parsedBaseDate);
        if (isNaN(parsedBaseDate)) {
            parsedBaseDate = new Date();
        }

        this.originalDate = parsedBaseDate;
        // if (isNaN(this.originalDate)) {
        //     this.originalDate = new Date(); 
        // }
    
        const hh = String(this.originalDate.getHours()).padStart(2, '0');
        const mm = String(this.originalDate.getMinutes()).padStart(2, '0');
    
        this.hours = [...Array(24).keys()].map(h => String(h).padStart(2, "0"));
        this.minutes = [...Array(60).keys()].map(m => String(m).padStart(2, "0"));
    
        this.eGui = document.createElement("div");
        this.eGui.style.display = "flex";
        this.eGui.style.alignItems = "center";
        this.eGui.style.height = "100%";
        this.eGui.style.width = "100%";
        this.eGui.style.backgroundColor = "white";
    
        this.createInput("hour", hh);
        this.eGui.appendChild(document.createTextNode(":"));
        this.createInput("minute", mm);
        this.highlightedIndex = { hour: -1, minute: -1 };
    }
    

    createInput(type, initialValue) {
        const container = document.createElement("div");
        container.style.position = "relative";
        container.style.display = "inline-block";

        const input = document.createElement("input");
        input.type = "text";
        input.style.width = "40px";
        input.style.height = "100%";
        input.style.border = "none";
        input.style.paddingRight = "20px";
        input.value = initialValue;

        const icon = document.createElement("i");
        icon.className = "fa fa-caret-down";
        icon.style.position = "absolute";
        icon.style.top = "50%";
        icon.style.right = "4px";
        icon.style.transform = "translateY(-50%)";
        icon.style.pointerEvents = "none";

        const suggestionsBox = document.createElement("div");
        suggestionsBox.style.position = "absolute";
        suggestionsBox.style.border = "1px solid #ccc";
        suggestionsBox.style.background = "white";
        suggestionsBox.style.zIndex = "1000";
        suggestionsBox.style.display = "none";
        suggestionsBox.style.maxHeight = "150px";
        suggestionsBox.style.overflowY = "auto";
        suggestionsBox.style.minWidth = "40px";

        document.body.appendChild(suggestionsBox); // Append to body!

        input.addEventListener("input", () => {
            // Only keep digits
            let raw = input.value.replace(/\D/g, "");
        
            // Limit to 2 digits
            if (raw.length > 2) {
                raw = raw.slice(-2);
            }
        
            // Convert to number and cap based on type
            let num = parseInt(raw || "0", 10);
            const max = type === "hour" ? 23 : 59;
        
            if (num > max) num = max;
        
            // Format with padding
            input.value = String(num).padStart(2, "0");
        
            this.onInputChange(type, input, suggestionsBox);
            this.updateBoxPosition(input, suggestionsBox);
        });
        
               

        input.addEventListener("focus", () => {
            this.onInputChange(type, input, suggestionsBox);
            this.updateBoxPosition(input, suggestionsBox);
        });

        input.addEventListener("keydown", (e) =>
            this.handleKeyDown(e, type, suggestionsBox, input)
        );

        input.addEventListener("blur", () => {
            setTimeout(() => suggestionsBox.style.display = "none", 200);
        });

        container.appendChild(input);
        container.appendChild(icon);
        this.eGui.appendChild(container);

        if (type === "hour") {
            this.eHour = input;
            this.hourSuggestions = suggestionsBox;
        } else {
            this.eMinute = input;
            this.minuteSuggestions = suggestionsBox;
        }
    }

    updateBoxPosition(input, box) {
        const rect = input.getBoundingClientRect();
        box.style.left = `${rect.left + window.scrollX}px`;
        box.style.top = `${rect.bottom + window.scrollY}px`;
        box.style.width = `${rect.width}px`;
    }

    onInputChange(type, input, suggestionsBox) {
        const query = input.value.trim();
        const source = type === "hour" ? this.hours : this.minutes;
        const filtered = source.filter((v) => v.startsWith(query));
        this.showSuggestions(filtered, suggestionsBox, input, type);
        this.updateBoxPosition(input, suggestionsBox);
    }    

    showSuggestions(filtered, box, input, type) {
        box.innerHTML = "";
    
        this.highlightedIndex[type] = filtered.length > 0 ? 0 : -1;
    
        filtered.forEach((item, idx) => {
            const div = document.createElement("div");
            div.textContent = item;
            div.style.padding = "4px";
            div.style.cursor = "pointer";
    
            div.addEventListener("mouseenter", () => {
                this.highlightedIndex[type] = -1;
                div.style.background = "#f0f0f0";
            });
            div.addEventListener("mouseleave", () => this.updateHighlight(type, box));
            div.addEventListener("mousedown", () => {
                input.value = item;
                box.style.display = "none";
            });
    
            box.appendChild(div);
        });
    
        this.updateHighlight(type, box);
        box.style.display = filtered.length > 0 ? "block" : "none";
    }
    
    updateHighlight(type, box) {
        const children = box.children;
        for (let i = 0; i < children.length; i++) {
            if (i === this.highlightedIndex[type]) {
                children[i].style.background = "#d0ebff";
                children[i].scrollIntoView({ block: "nearest" });
            } else {
                children[i].style.background = "white";
            }
        }
    }    

    handleKeyDown(e, type, box, input) {
        const items = Array.from(box.children);
        if (items.length === 0) return;
    
        let index = this.highlightedIndex[type];
    
        if (e.key === "ArrowDown") {
            e.preventDefault();
            index = (index + 1) % items.length;
            this.highlightedIndex[type] = index;
            this.updateHighlight(type, box);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            index = (index - 1 + items.length) % items.length;
            this.highlightedIndex[type] = index;
            this.updateHighlight(type, box);
        } else if (e.key === "Enter" && index >= 0) {
            e.preventDefault();
            input.value = items[index].textContent;
            box.style.display = "none";
    
            if (type === "hour") {
                this.eMinute.focus();
                this.onInputChange("minute", this.eMinute, this.minuteSuggestions);
            } else {
                this.params.stopEditing();
                this.params.context.getNextEditableCell(this.params);
            }
        } else if (e.key === "Escape") {
            box.style.display = "none";
        }
    }

    getGui() {
        return this.eGui;
    }

    afterGuiAttached() {
        this.eHour.focus();
        this.onInputChange("hour", this.eHour, this.hourSuggestions);
    }

    getValue() {
        const hour = this.eHour.value.padStart(2, "0");
        const minute = this.eMinute.value.padStart(2, "0");
    
        const updated = new Date(this.originalDate); // Use the stored valid date
        updated.setHours(parseInt(hour), parseInt(minute), 0, 0);
    
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
            "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = monthNames[updated.getMonth()];
        const day = String(updated.getDate()).padStart(2, "0");
        const year = updated.getFullYear();
        const h = String(updated.getHours()).padStart(2, '0');
        const m = String(updated.getMinutes()).padStart(2, '0');
        const s = String(updated.getSeconds()).padStart(2, '0');
    
        return `${month}, ${day} ${year} ${h}:${m}:${s}`;
    }    

    destroy() {
        this.hourSuggestions?.remove();
        this.minuteSuggestions?.remove();
    }
}

class TimeColumn {
    constructor(field, headerName, width = 100, options = {}) {
        this.field = field;
        this.headerName = headerName;
        this.width = width;
        this.cellEditor = TimeEditor;
        this.headerClass = "left-header";

        Object.assign(this, options);
    }
}

class Select2CellEditor {
    init(params) {
        this.params = params;
        this.eInput = document.createElement("select");
        this.eInput.style.width = "100%";

        // Append to AG Grid cell container
        params.eGridCell.appendChild(this.eInput);

        // Fetch options dynamically
        if (params.apiUrl) {
            $(this.eInput).select2({
                width: "100%",
                dropdownAutoWidth: true,
                minimumInputLength: 1,
                ajax: {
                    url: params.apiUrl,
                    dataType: "json",
                    delay: 1000,
                    data: function (query) {
                        return { term: query.term };
                    },
                    processResults: function (data) {
                        return {
                            results: data.map(item => ({
                                id: item.id,
                                text: item.label,
                                name: item.name
                            }))
                        };
                    }
                }
            }).on("select2:select", (e) => {
                params.data["ACCOUNT_ID"] = e.params.data.id;
                params.data["ACCOUNT_NAME"] = e.params.data.name;
                params.stopEditing();
            });
            setTimeout(() => {
                $(this.eInput).select2("open");
            }, 50);

        }
        else {
            params.options.forEach(option => {
                const optionElement = document.createElement("option");
                optionElement.value = option;
                optionElement.textContent = option;
                this.eInput.appendChild(optionElement);
            });
            setTimeout(() => {
                $(this.eInput).select2({
                    width: "100%",
                    dropdownAutoWidth: true,
                    minimumResultsForSearch: 0
                }).on("select2:close", () => {
                    params.stopEditing();
                });

                $(this.eInput).select2("open");
            }, 10);
        }

        this.eInput.value = params.value || "";

    }

    getGui() {
        return this.eInput;
    }

    afterGuiAttached() {
        this.eInput.focus();
    }

    getValue() {
        return $(this.eInput).val();
    }

    destroy() {
        $(this.eInput).select2("destroy");
    }
}

class NumberFormatterCellEditor {
    init(params) {
        this.params = params;
        this.enterPressed = false;
        this.eInput = document.createElement("input");
        this.eInput.type = "text";
        this.eInput.classList.add("ag-cell-editor");

        // Fix: Properly handle 0 value
        this.eInput.value =
            params.value !== null && params.value !== undefined
                ? this.formatNumber(params.value)
                : "0";

        // Live input formatting
        this.eInput.addEventListener("input", (event) => {
            let rawValue = event.target.value.replace(/,/g, ""); // Remove commas

            // Keep only digits and one dot
            rawValue = rawValue.replace(/[^0-9.]/g, "");
            const parts = rawValue.split(".");
            if (parts.length > 2) {
                rawValue = parts[0] + "." + parts[1]; // Remove extra dots
            }

            // Prevent leading zeros in whole numbers like "0123"
            if (parts[0].length > 1 && parts[0].startsWith("0")) {
                parts[0] = parts[0].replace(/^0+/, "") || "0"; // Strip leading zeros but leave single 0
            }

            rawValue = parts.join(".");

            this.eInput.value = this.formatNumber(rawValue);
        });

        // Save on Enter
        this.eInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                this.enterPressed = true;
                this.params.api.stopEditing();
        
                this.params.context.getNextEditableCell(this.params);    
            }
        });
        
        this.eInput.addEventListener("blur", () => {
            if (!this.enterPressed) {
                this.params.context.onSubmit(this.params);
            }
        });
    }

    getGui() {
        return this.eInput;
    }

    afterGuiAttached() {
        this.eInput.focus();
        this.eInput.select();
    }

    getValue() {
        const raw = this.eInput.value.replace(/,/g, "");
        return raw === "" ? null : parseFloat(raw);
    }

    // Adds commas, preserves decimals
    formatNumber(value) {
        if (value === null || value === undefined || value === "") return "0";

        const [intPart, decimalPart] = String(value).split(".");

        const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

        return decimalPart !== undefined ? `${withCommas}.${decimalPart}` : withCommas;
    }
}

class PercentageFormatterCellEditor {
    init(params) {
        this.params = params;
        this.eInput = document.createElement("input");
        this.eInput.type = "text";
        this.eInput.classList.add("ag-cell-editor");

        const rawValue = params.value !== null && params.value !== undefined ? params.value : "";
        this.eInput.value = `${rawValue}%`;

        this.eInput.addEventListener("input", (event) => {
            let input = event.target.value.replace(/[^0-9.]/g, ""); // allow only digits and one dot

            // Ensure only one dot
            const parts = input.split(".");
            if (parts.length > 2) {
                input = parts[0] + "." + parts[1];
            }

            this.eInput.value = input + "%";
        });

        this.eInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                this.params.api.stopEditing();
            }
        });
    }

    getGui() {
        return this.eInput;
    }

    afterGuiAttached() {
        this.eInput.focus();
        this.eInput.setSelectionRange(0, this.eInput.value.length - 1); // exclude '%' on selection
    }

    getValue() {
        const raw = this.eInput.value.replace("%", "");
        return raw === "" ? null : parseFloat(raw);
    }
}



class TextCellEditor {
    init(params) {
        this.params = params;

        // Create container
        this.eGui = document.createElement("div");
        this.eGui.style.position = "relative";
        this.eGui.style.width = "100%";

        // Create input field
        this.input = document.createElement("input");
        this.input.type = "text";
        this.input.value = params.value || "";
        this.input.style.width = "100%";
        this.input.style.paddingRight = "25px"; // Space for the button
        this.input.style.boxSizing = "border-box";

        // Create clear button
        this.clearButton = document.createElement("button");
        this.clearButton.innerText = "✕";
        this.clearButton.style.position = "absolute";
        this.clearButton.style.right = "5px"; // Adjust padding from right
        this.clearButton.style.top = "50%";
        this.clearButton.style.transform = "translateY(-50%)"; // Center vertically
        this.clearButton.style.border = "none";
        this.clearButton.style.background = "transparent";
        this.clearButton.style.color = "red";
        this.clearButton.style.cursor = "pointer";
        this.clearButton.style.fontSize = "14px";

        // Clear button click event
        this.clearButton.addEventListener("click", (event) => {
            event.stopPropagation(); // Prevent closing the editor
            this.input.value = "";
        });

        this.input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                this.params.api.stopEditing();
        
                this.params.context.getNextEditableCell(this.params);    
            }
        });

        // Append elements
        this.eGui.appendChild(this.input);
        this.eGui.appendChild(this.clearButton);
    }

    getGui() {
        return this.eGui;
    }

    getValue() {
        return this.input.value;
    }

    afterGuiAttached() {
        this.input.focus();
    }

    destroy() {
        this.clearButton.removeEventListener("click", this.clear);
    }
}

class AutoCompleteCellEditor{
    init(params) {
        this.params = params;
        this.originalValue = params.value || "";
        this.selectedValue = null;
        this.suggestions = [];
        this.highlightedIndex = -1;

        // Main container
        this.eGui = document.createElement("div");
        this.eGui.style.position = "relative";
        this.eGui.style.width = "100%";
    
        // Create input
        this.eInput = document.createElement("input");
        this.eInput.type = "text";
        this.eInput.style.width = "100%";
        this.eInput.style.paddingRight = "25px"; // space for button
        this.eInput.value = this.originalValue;
    
        // Create clear button
        this.clearButton = document.createElement("button");
        this.clearButton.innerText = "✕";
        this.clearButton.style.position = "absolute";
        this.clearButton.style.right = "5px";
        this.clearButton.style.top = "50%";
        this.clearButton.style.transform = "translateY(-50%)";
        this.clearButton.style.border = "none";
        this.clearButton.style.background = "white";
        this.clearButton.style.color = "red";
        this.clearButton.style.cursor = "pointer";
        this.clearButton.style.fontSize = "14px";
        this.clearButton.style.zIndex = "10";
        this.clearButton.style.padding = "0 4px";
    
        // Clear button logic
        this.clearButton.addEventListener("click", (event) => {
            event.stopPropagation(); // Prevent blur
            this.eInput.value = "";
            this.selectedValue = "";
            // this.eInput.focus();
            this.onInputChange();
        });
    
        // Append elements
        this.eGui.appendChild(this.eInput);
        this.eGui.appendChild(this.clearButton);
    
        // Suggestion dropdown
        this.suggestionsContainer = document.createElement("div");
        this.suggestionsContainer.style.position = "absolute";
        this.suggestionsContainer.style.border = "1px solid #ccc";
        this.suggestionsContainer.style.background = "white";
        this.suggestionsContainer.style.zIndex = "1000";
        this.suggestionsContainer.style.display = "none";
        this.suggestionsContainer.style.maxHeight = "150px";
        this.suggestionsContainer.style.overflowY = "auto";
        // this.suggestionsContainer.style.minWidth = "100%";
    
        document.body.appendChild(this.suggestionsContainer);
    
        // Events
        this.eInput.addEventListener("input", () => this.onInputChange());
        this.eInput.addEventListener("keydown", (e) => this.onKeyDown(e));
        // this.eInput.addEventListener("blur", () => {
        //     this.params.context.onSubmit(this.params);
        //     this.params.api.stopEditing();
        //     this.hideSuggestions();
        // });
        
        this.eInput.addEventListener("blur", () => this.hideSuggestions());
    
        // Initial fetch for suggestions
        this.onInputChange();
    }
    
    
    onInputChange() {
        const query = this.eInput.value.trim();
        console.log("a", query);
        this.updatePosition();

        if (this.params.apiUrl) {
            fetch(`${this.params.apiUrl}&term=${query}`)
                .then(response => response.json())
                .then(data => {
                    const suggestions = data.map(item => {
                        const obj = {};
                        for (const key in item) {
                            if (item.hasOwnProperty(key)) {
                                obj[key] = item[key];
                            }
                        }
                        return obj;
                    });
                    if(query===""){
                        suggestions.unshift({ id: "", label: "" });
                    }
                    this.showSuggestions(suggestions);
                })
                .catch(() => this.showNoData());
        } else if (this.params.options) {
            const filteredOptions = this.params.options.filter(option =>
                option.toLowerCase().includes(query.toLowerCase())
            );
            this.showSuggestions(filteredOptions.map(opt => ({ id: opt, label: opt })));
        }
    }

    showSuggestions(suggestions) {
        this.suggestions = suggestions;
        this.highlightedIndex = 0; 

        this.suggestionsContainer.innerHTML = "";
        if (!suggestions.length) {
            this.showNoData();
            return;
        }

        suggestions.forEach((suggestion, index) => {
            const div = document.createElement("div");
            div.textContent = suggestion.label;
            div.style.padding = "5px";
            div.style.cursor = "pointer";
            div.style.minHeight = "12px";
            div.style.borderBottom = "1px solid #eee";
            if (index === this.highlightedIndex) {
                div.style.background = "#d0ebff";
            }
            div.addEventListener("mouseenter", () => div.style.background = "#f0f0f0");
            div.addEventListener("mouseleave", () => div.style.background = "white");
            div.addEventListener("mousedown", () => {
                this.selectSuggestion(suggestion);
                this.params.context.onSubmit(this.params);
            });
            this.suggestionsContainer.appendChild(div);
        });

        this.suggestionsContainer.style.display = "block";
    }

    updateHighlight() {
        const children = this.suggestionsContainer.children;
        for (let i = 0; i < children.length; i++) {
            if (i === this.highlightedIndex) {
                children[i].style.background = "#d0ebff";
                children[i].scrollIntoView({ block: "nearest" });
            } else {
                children[i].style.background = "white";
            }
        }
    }
       

    selectSuggestion(suggestion) {
        this.eInput.value = suggestion[this.params.valueField];
        this.selectedValue = suggestion[this.params.valueField];
        if (typeof this.params.mapSelection === "function") {
            this.params.mapSelection(this.params, suggestion);
        }

        this.hideSuggestions();
        if (this.suggestionsContainer && this.suggestionsContainer.parentNode) {
            this.suggestionsContainer.parentNode.removeChild(this.suggestionsContainer);
        }
        this.params.stopEditing();
    }

    onKeyDown(event) {
        if (event.key === "ArrowDown") {
            if (this.suggestions.length > 0) {
                this.highlightedIndex = (this.highlightedIndex + 1) % this.suggestions.length;
                this.updateHighlight();
            }
            event.preventDefault();
        } else if (event.key === "ArrowUp") {
            if (this.suggestions.length > 0) {
                this.highlightedIndex = (this.highlightedIndex - 1 + this.suggestions.length) % this.suggestions.length;
                this.updateHighlight();
            }
            event.preventDefault();
        } else if (event.key === "Enter") {
            if (this.suggestions.length > 0 && this.highlightedIndex >= 0) {
                this.selectSuggestion(this.suggestions[this.highlightedIndex]);
            } else {
                this.params.stopEditing();
            }
            this.params.context.getNextEditableCell(this.params);

        } else if (event.key === "Escape") {
            this.hideSuggestions();
        }
    }
        
    updatePosition() {
        const rect = this.eInput.getBoundingClientRect();
        this.suggestionsContainer.style.top = `${rect.bottom + window.scrollY}px`;
        this.suggestionsContainer.style.left = `${rect.left + window.scrollX}px`;
        this.suggestionsContainer.style.width = `${rect.width}px`;
    }

    hideSuggestions() {
        setTimeout(() => {
            this.suggestionsContainer.style.display = "none";
        }, 200);
    }

    showNoData() {
        this.suggestionsContainer.innerHTML = "";
        const noDataDiv = document.createElement("div");
        noDataDiv.textContent = "No Data";
        noDataDiv.style.padding = "5px";
        noDataDiv.style.color = "#888";
        noDataDiv.style.textAlign = "center";
        this.suggestionsContainer.appendChild(noDataDiv);
        this.suggestionsContainer.style.display = "block";
    }

    getGui() {
        return this.eGui;
    }

    afterGuiAttached() {
        this.eInput.focus();
        this.updatePosition();
    }

    getValue() {
        return this.selectedValue !== null ? this.selectedValue : this.originalValue;
    }

    destroy() {
        this.suggestionsContainer.remove();
    }
}

class AutoCompleteColumn {
    constructor(field, headerName, width = 150, apiUrl = null, options = [], valueField = "id", mapSelection = null, optional = {}) {
        return new GridColumn(field, headerName, width, {
            cellEditor: AutoCompleteCellEditor,
            cellEditorParams: (params) => ({
                apiUrl: typeof apiUrl === "function" ? apiUrl(params) : apiUrl,
                options: options,
                valueField: valueField,  // Allow setting which field is used as input
                mapSelection: mapSelection // Allow setting how selected data is mapped
            }),

            ...optional
        });
    }
}


class Select2Column {
    constructor(field, headerName, width = 150, apiUrl, options = [], optional = {}) {
        return new GridColumn(field, headerName, width, {
            cellEditor: Select2CellEditor,
            cellEditorPopup: true,
            filter: "agSetColumnFilter",
            editable: true,
            cellEditorParams: {
                apiUrl: apiUrl, // Pass options dynamically
                options: options
            },
            ...optional
        });
    }
}

class SelectEditor {
    init(params) {
        this.params = params;

        this.eSelect = document.createElement('select');
        this.eSelect.classList.add("ag-cell-editor");

        const values = params.values || params.cellEditorParams?.values || [];

        for (const val of values) {
            const option = document.createElement('option');
            option.value = val;
            option.textContent = val;
            this.eSelect.appendChild(option);
        }

        if (params.value != null) {
            this.eSelect.value = params.value;
        }

        this.eSelect.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                this.params.api.stopEditing();

                this.params.context.getNextEditableCell(this.params);
            }
        });

        this.eSelect.addEventListener('change', () => {
            this.params.api.stopEditing();
        });
    }

    getGui() {
        return this.eSelect;
    }

    afterGuiAttached() {
        this.eSelect.focus();
    }

    getValue() {
        return this.eSelect.value;
    }
}

class SelectColumn {
    constructor(field, headerName, width = 150, options = [], optional = {}) {
        return new GridColumn(field, headerName, width, {
            editable: true,
            cellEditor: SelectEditor,
            cellEditorParams: {
                values: options
            },              
            ...optional
        });
    }
}


class TextColumn {
    constructor(field, headerName, width = 150, options) {
        return new GridColumn(field, headerName, width, {
            cellEditor: TextCellEditor,
            ...options
        })
    }
}

class NumericColumn {
    constructor(field, headerName, width = 150, options = {}, decimalPlaces = 2) {
        function formatNumber(value) {           
            if (value === "") return "0";
            if (isNaN(value) || value === null) return "";
            value = parseFloat(value);
            if (decimalPlaces !== null) {
                value = value.toFixed(decimalPlaces);
            }
            
            let [integerPart, decimalPart] = String(value).split(".");
        
            // Add commas to the integer part
            integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
            
            return decimalPart ? `${integerPart}.${decimalPart}` : integerPart;
        }
        

        this.field=field;
        this.headerName=headerName;
        this.width = width;
        this.cellEditor = NumberFormatterCellEditor;
        this.headerClass = "right-header";
        this.cellClass = "right-aligned-editor";
        this.cellStyle=  { textAlign: "right" };
        this.valueFormatter= (params) => formatNumber(params.value);
        Object.assign(this, options);
    }
}

class PercentageColumn {
    constructor(field, headerName, width = 150, options) {
        function formatNumber(value) {
            if (isNaN(value)) return "";
            return `${value}%`;
        }

        return new GridColumn(field, headerName, width, {
            cellEditor: PercentageFormatterCellEditor,
            headerClass: "right-header",
            cellClass: "right-aligned-editor",
            cellStyle: { textAlign: "right" },
            valueFormatter: (params) => formatNumber(params.value),
            ...options
        });
    }
}

class HeaderCheckbox {
    init(params) {
      this.params = params;
  
      // Create input element mimicking Ag-Grid checkbox
      this.eGui = document.createElement('input');
      this.eGui.type = 'checkbox';
      Object.assign(this.eGui.style, {
        width: '16px',
        height: '16px',
        cursor: 'pointer',
        margin: '0 auto',
        display: 'block',
      });
  
      this.eGui.addEventListener('change', () => {
        const checked = this.eGui.checked;
  
        // Call external logic if provided
        if (typeof this.params.onToggle === 'function') {
          this.params.onToggle(checked, this.params.api);
        }
      });
    }
  
    getGui() {
      return this.eGui;
    }
  
    refresh() {
      return false;
    }
  
    // Optional: update checkbox state if rows change
    setChecked(value) {
      this.eGui.checked = value;
    }
  }
    
  
  

class MultiCheckboxColumn {
    constructor(field, headerName, selectedRows = new Set(), containerId = "", options = {}, onValueChanged = (params)=>{} ) {
        this.field = field;
        this.headerName = headerName;
        this.width = 50;
        this.cellRenderer = "agCheckboxCellRenderer";
        this.cellEditor = "agCheckboxCellEditor";
        this.editable = true;
        this.valueGetter = params => !!params.data[field];
        this.valueSetter = params => {
        params.data[field] = params.newValue ? 1 : 0;
        return true;
        };
        this.onCellValueChanged = (params) => {
            const rowId = params.node.id;
            const gridElement = document.querySelector(`#myGrid_${containerId}`);
            const rowElement = gridElement.querySelector(`[row-id="${rowId}"]`);

            if (rowElement) {
                if (params.newValue) {
                    selectedRows.add(params.data);
                    rowElement.style.backgroundColor = "#90CAF9";  
                    rowElement.setAttribute("data-checked", "true");
                } else {
                    selectedRows.delete(params.data);
                    rowElement.removeAttribute("data-checked");
                    rowElement.style.backgroundColor = ""; 
                }
            }
            console.log("selected rows", selectedRows);
            onValueChanged(params);
        };
        this.headerClass = "center-header";
        this.cellStyle = {
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            pointerEvents: "auto" // ✅ Allow only checkbox click
        };
        Object.assign(this, options);
    }
}


class CheckboxColumn {
    constructor(field, headerName, width = 100, editable = true, options = {}) {
        return new GridColumn(field, headerName, width, {
            cellRenderer: "agCheckboxCellRenderer",
            filter: "agBooleanColumnFilter",
            cellEditor: "agCheckboxCellEditor",
            editable: editable,
            valueGetter: params => !!params.data[field],
            valueSetter: params => {
                params.data[field] = params.newValue ? 1 : 0;
                return true;
            },
            headerClass: "center-header",
            cellStyle: { display: "flex", justifyContent: "center", alignItems: "center" },
            ...options
        });
    }
}

class GridComponent {
    constructor(containerId) {
        this.containerId = containerId;
        this.url = "";
        this.gridApi = null;
        this.currentPage = 1;
        this.totalPages = 5;
        this.totalRecord = 0;
        this.pageSize = 10;
        this.sortColumn = "";
        this.sortDir = "";
        this.debounceTimer = null;
        this.columnDefs = [];
        this.requiredColumns = [];
        this.isResizableDefault = true;
        this.isFilterDefault = true;
        this.isSortableDefault = true;
        this.headerColor = "rgb(67, 142, 185)";
        this.treeData = false;
        this.rowMap = {}
        this.treeMaxLevel = 0;
        this.treeLevelStyle = `
            .row-level-0{
                font-weight: bold;
                background-color: #ffe0b2;
            }
            
            .row-level-1{
                font-weight: bold;
            }        
        `
        this.dynamicColumnDefs = null;
        this.dynamicFooterData = null;
        this.userCellClickHandler = null;
        this.onSubmit = null;
        this.editedRows = [];
        this.onCellValueChanged = null;
        this.onRowChanged = null;
        this.editableRows = [];
        this.editableCellCondition = null;
        this.isAddData = null;
        this.rowData = [{}];
        this.minRows = 0;
        this.pinnedBottomRowData = null;
        this.customFooter = "";
        this.footerGrid = "";
        this.showPagination = true;
        this.singleClickEdit = false,
        this.height = "300px";
        this.maxHeight = "100vh";
        this.lastSelectedRow = null;
        this.lastEditedRow = 0;
        // this.selectedRows = []
    }

    // Initialize the component (Render UI + Setup Logic)
    initialize() {
        this.renderUI();
        this.setupEventListeners();
        this.setupGrid();
    }

    // Render UI into the container
    renderUI() {
        let customFoot = "";
        if (this.customFooter !== '') {
            customFoot = `
                ${this.customFooter}`
        }
        let pagination = "";
        if (this.showPagination){
            pagination = `
            <div style="display: flex; align-items: center; gap: 25px;">
                <div style="display: flex; gap: 5px; align-items: center;">
                    <span>Page Size:</span>
                    <select id="pageSize_${this.containerId}" 
                        style="padding: 5px; width: 50px; border: 1px solid rgba(0,0,0,0.25); border-radius: 5px;">
                        <option value="10">10</option>
                        <option value="50">50</option>
                        <option value="100">100</option>
                    </select>    
                </div>
                <span id="totalRow_${this.containerId}" style="padding-left: 5px; padding-right: 5px;">1 to 1 of 10</span>
                <div style="display: flex; gap: 10px; align-items: center;">
                    <button id="firstPage_${this.containerId}" type="button" disabled style="padding: 4px; display: flex; align-items: center; justify-content: center; font-size: 12px;">
                        <i class="fa fa-angles-left"></i>
                    </button>
                    <button id="prevPage_${this.containerId}" type="button" disabled style="padding: 4px; display: flex; align-items: center; justify-content: center; font-size: 12px;">
                        <i class="fa fa-chevron-left"></i>
                    </button>
                    <span id="currentPage_${this.containerId}" style="line-height: 0; font-size: 11px;">Page 1 of 1</span>
                    <button id="nextPage_${this.containerId}" type="button" style="padding: 4px ; display: flex; align-items: center; justify-content: center; font-size: 12px;">
                        <i class="fa fa-chevron-right"></i>
                    </button>
                    <button id="lastPage_${this.containerId}" type="button" disabled style="padding: 4px; display: flex; align-items: center; justify-content: center; font-size: 12px;">
                        <i class="fa fa-angles-right"></i>
                    </button>
                </div>
            </div>
            `;
        }
        document.getElementById(this.containerId).innerHTML = `
            <div style="width: 100%;">
                <div style="width: 100%; overflow: auto;">
                    <div id="myGrid_${this.containerId}" cglass="ag-theme-alpine" style="width: 100%">
                    </div>
                </div>               
                ${this.footerGrid}
                <div id="myGrid_${this.containerId}_footer" style="max-width: 100%;">
                    <div style="padding: 5px; border-top: 1px solid rgba(0,0,0,0.15); ">
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 5px; width: 100%;">
                            ${customFoot}
                            ${pagination}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    changeRowColorOnClick(params){
        const rowId = params.node.id;
        const gridElement = document.querySelector(`#myGrid_${this.containerId}`);
        const rowElement = gridElement.querySelector(`[row-id="${rowId}"]`);

        // ✅ Restore previously clicked row's color
        if (this.lastSelectedRow) {
            if (this.lastSelectedRow.getAttribute("data-checked") === "true") {
                this.lastSelectedRow.style.backgroundColor = "#90CAF9";  // Restore blue
            } else {
                this.lastSelectedRow.style.backgroundColor = "";  // Reset to default
            }
        }

        // ✅ Apply yellow highlight for clicked row
        if (rowElement) {
            rowElement.style.backgroundColor = "#ffeb3b";  // Highlight yellow
            this.lastSelectedRow = rowElement;
        }
    }

    // FUNCTIONS FOR EXPANDING ROWS

    // Assign unique internal IDs to tree nodes and build a lookup map (only if treeData)
    assignNodeIds(data, parentId = null, map = new Map()) {
        if (!Array.isArray(data)) return map;

        data.forEach((row, index) => {
            // Unique ID for this node (e.g. "root-0-1-2")
            row._nodeId = parentId ? `${parentId}-${index}` : `root-${index}`;
            row._parentId = parentId;
            row.expanded = row.expanded || false;

            // Store in lookup map
            map.set(row._nodeId, row);

            if (row.CHILDREN && Array.isArray(row.CHILDREN)) {
                this.assignNodeIds(row.CHILDREN, row._nodeId, map);
            }
        });

        return map;
    }

    findRowInTree(tree, targetRow, key) {
        for (const row of tree) {
            if (row[key] === targetRow[key]) return row;
            if (row.CHILDREN) {
            const found = this.findRowInTree(row.CHILDREN, targetRow, key);
            if (found) return found;
            }
        }
        return null;
    }

    collapseAllChildren(row) {
        if (row.CHILDREN) {
            for (const child of row.CHILDREN) {
            child.expanded = false;
            this.collapseAllChildren(child);
            }
        }
    }

    flattenVisibleRows(data, level = 0) {
        if (!this.treeData) return data; // ✅ Skip flattening if not a tree

        return data.flatMap((row, index) => {
            const rowWithMeta = { ...row, _rowIndex: `${level}-${index}`, level };
            const children = (row.expanded && row.CHILDREN)
                ? this.flattenVisibleRows(row.CHILDREN, level + 1)
                : [];
            return [rowWithMeta, ...children];
        });
    }


    updateVisibleData(params, gridComponent) {
        params.api.setGridOption("rowData", this.flattenVisibleRows(this.rowData));
        gridComponent.changeRowColorOnClick(params);
    }
    // END FUNCTIONS FOR EXPANDING ROWS

    // Setup AG Grid
    setupGrid() {
        let isProcessingNextCell = false;

        const gridOptions = {
            headerHeight: 25,
            rowHeight: 25,
            columnDefs: this.columnDefs,
            rowData: [],
            singleClickEdit: this.singleClickEdit,
            pinnedBottomRowData: this.pinnedBottomRowData,
            context: {
                onSubmit: async (params)=>{
                    if(typeof this.onRowChanged === 'function'){
                        await this.onSubmit(params);
                    }
                },
                getNextEditableCell: async (params) => {
                    if (isProcessingNextCell) return; 
                    isProcessingNextCell = true;

                    try {
                        const api = params.api;
                        const column = params.column;
                        const rowIndex = params.rowIndex;
                        
                        const allColumns = api.getAllDisplayedColumns();
                        const rowCount = api.getDisplayedRowCount();
                    
                        let currentColIndex = allColumns.findIndex(col => col.getColId() === column.getColId());
                    
                        for (let r = rowIndex; r < rowCount; r++) {
                            for (let c = currentColIndex + 1; c < allColumns.length; c++) {
                                const nextColumn = allColumns[c];
                                const colId = nextColumn.getColId();
                        
                                if (nextColumn && colId !== 'check' && nextColumn.colDef.editable) {
                                    if (r !== rowIndex && typeof this.onRowChanged === 'function') {
                                        await this.onRowChanged(params); 
                                    }
            
                                    api.startEditingCell({ rowIndex: r, colKey: colId });
                                    return;
                                }
                            }
                            currentColIndex = -1;
                        }
            
                        if (typeof this.onRowChanged === "function") {
                            await this.onRowChanged(params);
                        }
                    } finally {
                        isProcessingNextCell = false; // ✅ Unlock
                    }
                }                
            },
            defaultColDef: {
                resizable: this.isResizableDefault,
                suppressSizeToFit: true,
                filter: this.isFilterDefault,
                editable: async (params) => {
                    if (typeof this.editableCellCondition === "function") {
                        return await this.editableCellCondition(params);
                    }
                
                    return false; 
                },
                sortable: this.isSortableDefault,
            },
            getRowClass: (params) => {
                if(!params.node.rowPinned){
                    if(!this.treeData){
                        if(params.node.rowIndex % 2 === 0){
                            return 'even-row';
                        }
                        else {
                            return 'odd-row';
                        }    
                    }
                    else {
                        for(let i=0; i<=this.treeMaxLevel; i++){
                            if(params.data.level==i){
                                return `row-level-${i}`;
                            }
                        }
                    }    
                }
                else {
                    return 'pinned-row';
                }
            },
            onRowClicked: async (params) => {
                console.log("Row clicked:", params.data);
                this.changeRowColorOnClick(params);
                if (typeof this.userCellClickHandler === "function") {
                    this.userCellClickHandler(params);
                }

                if (typeof this.editableCellCondition === "function") {
                    const isEditable = await this.editableCellCondition(params);
                    // this.editableRows[rowId] = isEditable;
                    // console.log(`Row ${rowId} isEditable:`, isEditable);

                    const requiredColumns = this.requiredColumns; // Get required columns dynamically
                    const prevRowNode = params.api.getDisplayedRowAtIndex(params.node.rowIndex - 1);

                    if (prevRowNode) {
                        const gridElement = document.querySelector(`#myGrid_${this.containerId}`);
                        requiredColumns.forEach((column) => {
                            const prevCellElement = gridElement.querySelector(
                                `[row-id="${prevRowNode.id}"] [col-id="${column}"]`
                            );

                            const cellValue = prevRowNode.data[column];

                            // Check if the value is empty/null/undefined or a blank string
                            const isEmpty = cellValue === null || cellValue === undefined || String(cellValue).trim() === "";

                            if (isEmpty && !isEditable) {
                                prevCellElement.style.border = "1px solid rgb(255, 102, 102)";
                            } else {
                                prevCellElement.style.border = ""; 
                            }
                        });
                    }
                }
            },

            onGridReady: (params) => {
                this.gridApi = params.api;
                this.fetchData(this.currentPage);

            },
            onSortChanged: (params) => {
                const columnState = this.gridApi.getColumnState();

                let sortedColumn = columnState.find(col => col.sort);

                this.sortColumn = sortedColumn.colId;
                this.sortDir = sortedColumn.sort;
                this.fetchData(1);
            },
            onCellValueChanged: (params) => {
                if (typeof this.onCellValueChanged === "function") {
                    this.onCellValueChanged(params);
                }
            },
        };

        const styles = `
            @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&family=Montserrat:wght@400;700&display=swap');
            @import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css');
           
            .action-btn {
                color: white; 
                padding: 4px 6px; 
                border-radius: 5px; 
                background-color: ${this.headerColor}
            }

            
            
            .action-btn{
                font-size: 11px !important;
            }

            .grid-btn {
                color: white; 
                padding: 5px; 
                border-radius: 5px; 
                background-color: ${this.headerColor};
            }

            .grid-btn:disabled {
                background-color: #999999;
                color: white; 
                padding: 5px; 
                cursor: not-allowed;
                opacity: 0.6;
            }


            #myGrid_${this.containerId} {
                border-radius: 0;
                border: none;
                width: 100%;
                height: ${this.height};
                max-height: ${this.maxHeight};
                display: inline-block;
            }

            .even-row {
                background-color: #f7f8fc;
            }
            .odd-row {
                background-color: white;
            }
            .pinned-row {
                color: white;
                font-weight: bold;
                background-color: ${this.headerColor};
            }

            ${this.treeLevelStyle}

            .ag-header {
                background-color: ${this.headerColor};
                font-size: 13px;
                color: white;
                position: sticky;
                top: 0;
                z-index: 2;
            }
            
            .ag-floating-bottom {
                overflow-y: hidden !important;
                background-color: ${this.headerColor};
            }

            button:disabled {
                padding: 0px;
                background-color: rgba(0,0,0,0);
                color: #ccc; 
                cursor: not-allowed; 
            }
            
            button {
                color: black; 
                background-color: rgba(0,0,0,0);
                border: none;
                padding: 0px;
                cursor: pointer;
            }

            .right-aligned-editor input {
                text-align: right !important;
            }            
            
            .ag-theme-alpine .ag-header-cell,
            .ag-theme-alpine .ag-header-group-cell {
                padding-left: 0px !important;
                padding-right: 0px !important;
            }
            
            .ag-header-container {
                display: flex;
                padding: 0px;
                margin: 0px;
                width: 100%;
            }

            .ag-header-cell-label {
                padding: 0px 3px !important;
                justify-content: center !important;
            }

            .ag-header-cell-label span{
                font-family: 'Poppins', sans-serif !important; 
                font-size: 11px !important;
            }

            .az-select {
                width: 100%;
            }

            .az-select input, ul {
                font-family: 'Poppins', sans-serif !important; 
                font-size: 11px !important;
            }

            .ag-theme-alpine {
                border: none !important;
                box-shadow: none !important;
                border-radius: 0px !important;
            }
            
            .ag-root-wrapper {
                border: none !important;
                border-radius: 0px !important;
            }
            
            .text-center {
                text-align: center !important;
            }
            
            .text-right {
                text-align: right !important;
            }
            
            .text-left {
                text-align: left !important;
            }

            .ag-cell.ag-cell-inline-editing {
                border-radius: 0 !important;
            }            
            
            .ag-header-cell {
                
                padding: 0px !important; 
            }

            .ag-row {
                padding: 0px !important;
            }

            .ag-cell {
                font-family: 'Poppins', sans-serif !important; 
                font-size: 10.5px;
                text-align: left;
                padding: 0px 2px !important; 
            }
            
            .ag-header-row, .ag-row {
                gap: 0px !important; 
            }
            
            .ag-floating-filter {
                padding-top: 4px;
                display: flex;
                gap: 1px;
            }

            .ag-floating-filter {
                height: 20px !important;
                padding: 0px !important;
            }

            .ag-floating-filter-input {
                height: 18px !important;
                max-height: 18px !important;
                font-size: 12px !important;
                padding: 0px 4px !important;
                box-sizing: border-box !important;
                line-height: 14px !important;
            }

            .ag-header-row-floating-filter {
                height: 25px !important;
            }

            .ag-input-field {
                height: 18px !important;
                max-height: 18px !important;
                padding: 0px 4px !important;
                box-sizing: border-box !important;
                line-height: 14px !important;
            }
          
            
            .ag-header-cell .ag-icon {
                margin-left: 5px !important;
                border-radius: 0;
            }
            
            .ag-header-cell.left-header .ag-header-cell-label {
                justify-content: flex-start !important; 
                text-align: left !important; 
                display: flex;
            }
            
            .ag-header-cell.right-header .ag-header-cell-label {
                justify-content: flex-end !important; 
                text-align: right !important; 
                display: flex; 
            }

            .ag-header-cell.center-header .ag-header-cell-label {
                justify-content: center !important;
                text-align: center !important; 
                display: flex; 
            }
            
        `;

        const styleSheet = document.createElement("style");
        styleSheet.type = "text/css";
        styleSheet.innerText = styles;
        document.head.appendChild(styleSheet);

        this.gridApi = agGrid.createGrid(document.querySelector(`#myGrid_${this.containerId}`), gridOptions);
    }

    updateUrl(newUrl) {
        this.url = newUrl.trim().replace(/[\r\n\t]/g, "");
        this.fetchData(1);
    }

    setUpTree(treeMaxLevel){
        this.treeData = true;
        this.treeMaxLevel = treeMaxLevel;
    }

    // Setup event listeners
    setupEventListeners() {
        if(this.showPagination){
            document.getElementById(`pageSize_${this.containerId}`).addEventListener("change", (e) => {
                this.pageSize = parseInt(e.target.value);
                if(this.minRows!==0){
                    this.minRows = parseInt(e.target.value);
                }
    
                this.fetchData(1);
            });
    
            document.getElementById(`nextPage_${this.containerId}`).addEventListener("click", () => this.changePage(1));
            document.getElementById(`prevPage_${this.containerId}`).addEventListener("click", () => this.changePage(-1));
            document.getElementById(`firstPage_${this.containerId}`).addEventListener("click", () => this.fetchData(1));
            document.getElementById(`lastPage_${this.containerId}`).addEventListener("click", () => this.fetchData(this.totalPages));    
        }
    }

    paddedRowData = (data) => {
        const filledData = [...data];
        const emptyRow = {
            
        };

        while (filledData.length < this.minRows) {
            console.log("a");
            filledData.push({ ...emptyRow });
        }

        return filledData;
    };

    setGridRowData(){
        if(!this.treeData){
            this.gridApi.setGridOption("rowData", this.paddedRowData(this.rowData));
        }
        else {
            this.gridApi.setGridOption("rowData", this.flattenVisibleRows(this.rowData));
        }
    }

    setDynamicFooter(footerName){
        if(typeof this.dynamicFooterData === "function"){
            this.pinnedBottomRowData = this.dynamicFooterData(footerName);            
            this.gridApi.setGridOption(
                "pinnedBottomRowData",
                this.pinnedBottomRowData
            )
        }
    }

    setDynamicColumn(columnName){
        if(typeof this.dynamicColumnDefs=== "function"){
            this.gridApi.setGridOption(
                "columnDefs", 
                this.columnDefs
            );
        }
    }

    // Fetch data from API
    async fetchData(page) {
        this.gridApi.setGridOption("loading", true);
        try {
            if(this.url) {
                const response = await fetch(`${this.url}&page=${page}&pageSize=${this.pageSize}&sortColumn=${this.sortColumn}&sortDir=${this.sortDir}`);
                const data = await response.json();
                this.rowData = data.DATA;
                if (this.treeData) {
                    this.rowMap = this.assignNodeIds(this.rowData);
                }

                this.setDynamicColumn(data.COLUMN);
                this.setDynamicFooter(data.FOOTER);
                this.setGridRowData();
                if(this.showPagination){
                    this.totalPages = data.TOTALPAGES || 1;
                    this.currentPage = page;
                    this.totalRecord = data.TOTALROW;
                    this.updatePaginationUI();    
                }
            }
            else {
                if (this.treeData) {
                    this.rowMap = this.assignNodeIds(this.rowData);
                }
                this.setGridRowData();
            }
            this.gridApi.setGridOption("loading", false);
            this.editedRows = [];
        } catch (error) {
            console.error("Error fetching data:", error);
            this.gridApi.setGridOption("loading", false);
        }
    }

    async checkRowEditability(rowData) {
        // Replace with actual API call
        return false;
    }

    // Function to add a new row
    addNewRow() {
        let rowData = [];
        this.gridApi.forEachNode(node => rowData.push(node.data));

        let newRow = {};
        if (rowData.length > 0) {
            newRow = { ...rowData[rowData.length - 1] };
        } else {
            newRow = {
            };
        }

        this.gridApi.applyTransaction({ add: [newRow] });
    }

    // Handle pagination updates
    updatePaginationUI() {
        document.getElementById(`currentPage_${this.containerId}`).innerText = `Page ${this.currentPage} of ${this.totalPages}`;
        document.getElementById(`totalRow_${this.containerId}`).innerText = `${(this.pageSize * (this.currentPage - 1)) + 1} to ${Math.min(this.pageSize * this.currentPage, this.totalRecord)} of ${this.totalRecord}`;
        document.getElementById(`prevPage_${this.containerId}`).disabled = this.currentPage === 1;
        document.getElementById(`firstPage_${this.containerId}`).disabled = this.currentPage === 1;
        document.getElementById(`nextPage_${this.containerId}`).disabled = this.currentPage === this.totalPages && this.minRows === 0;
        document.getElementById(`lastPage_${this.containerId}`).disabled = this.currentPage === this.totalPages;
    }

    // Change page by increment/decrement
    changePage(offset) {
        const newPage = this.currentPage + offset;
        if (newPage > 0 /*&& newPage <= this.totalPages*/) {
            this.fetchData(newPage);
        }
    }

    storeEditedRow(editedRow) {
        const index = this.editedRows.findIndex(row => row.id === editedRow.id);
        if (index > -1) {
            this.editedRows[index] = editedRow;
        } else {
            this.editedRows.push(editedRow);
        }
        console.log(editedRow);
    }
}

class AzSelect {
    constructor({ element, placeholder, apiUrl, valueField = "text", mapSelection = null, originalValue = "" }) {
        this.element = element;
        this.placeholder = placeholder;
        this.apiUrl = apiUrl;
        this.valueField = valueField;
        this.mapSelection = mapSelection;
        this.dropdown = null;
        this.suggestions = [];
        this.highlightedIndex = 0;
        this.selectedItem = null;
        this.selectedValue = null; 
        this.originalValue = originalValue;
        this.setup();
    }

    setup() {
        this.element.style.position = 'relative';
        this.azSelect = document.createElement("div");
        this.azSelect.className = "az-select";
        this.element.appendChild(this.azSelect)        
        // Input
        this.input = document.createElement("input");
        this.input.type = "text";
        this.input.placeholder = this.placeholder;
        this.input.value = this.originalValue;
        this.input.style.paddingRight = "24px";
        this.input.style.width = "100%";
        this.azSelect.appendChild(this.input);

        // Clear button
        this.clearBtn = document.createElement("button");
        this.clearBtn.innerHTML = "✕";
        Object.assign(this.clearBtn.style, {
            position: "absolute",
            right: "5px",
            top: "1px",
            bottom: "1px",
            border: "none",
            background: "transparent",
            color: "red",
            cursor: "pointer",
            padding: "0 4px",
            zIndex: "10"
        });
        this.clearBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            this.input.value = "";
            this.selectedItem = null;
            this.onInputChange(); // Re-fetch and show empty suggestions
            this.input.focus();
        });
        this.azSelect.appendChild(this.clearBtn);

        // Dropdown
        this.dropdown = document.createElement("ul");
        Object.assign(this.dropdown.style, {
            position: "fixed",
            top: "100%",
            left: "0",
            right: "0",
            background: "white",
            border: "1px solid #ccc",
            zIndex: "5000",
            maxHeight: "200px",
            overflowY: "auto",
            margin: "0",
            padding: "0",
            listStyle: "none",
            display: "none"
        });
        // this.azSelect.appendChild(this.dropdown);
        document.body.appendChild(this.dropdown);

        // Events
        this.input.addEventListener("focus", () => this.onInputChange());
        this.input.addEventListener("click", () => this.onInputChange());
        this.input.addEventListener("input", () => this.onInputChange());
        this.input.addEventListener("keydown", (e) => this.onKeyDown(e));
        document.addEventListener("click", (e) => this.onClickOutside(e));
    }

    positionDropdown() {
        const rect = this.input.getBoundingClientRect();
        this.dropdown.style.position = "absolute";
        this.dropdown.style.top = `${rect.bottom + window.scrollY}px`;
        this.dropdown.style.left = `${rect.left + window.scrollX}px`;
        this.dropdown.style.width = `${rect.width}px`;
    }
    

    async onInputChange() {
        const query = this.input.value.trim();
        const data = await this.fetchSuggestions(query);
        this.suggestions = data;

        // if (query === "") {
        //     this.suggestions.unshift({ [this.valueField]: "" }); // blank option
        // }

        this.renderSuggestions();
    }

    async fetchSuggestions(term) {
        try {
            const response = await fetch(`${this.apiUrl}&TERM=${encodeURIComponent(term)}`);
            const data = await response.json();
            return data.map(item => ({ ...item }));
        } catch (err) {
            console.error("API fetch error:", err);
            return [];
        }
    }

    renderSuggestions() {
        this.dropdown.innerHTML = "";
        if (this.suggestions.length === 0) {
            this.showNoData();
            return;
        }
    
        this.suggestions.forEach((item, index) => {
            const li = document.createElement("li");
            li.textContent = item[this.valueField] || "";
            li.tabIndex = 0;
            li.dataset.index = index;
    
            Object.assign(li.style, {
                padding: "8px",
                cursor: "pointer",
                borderBottom: "1px solid #eee",
                minHeight: "12px"
            });
    
            li.addEventListener("mouseenter", () => {
                this.highlightedIndex = index;
                this.updateHighlight();
            });
    
            li.addEventListener("click", () => {
                this.selectSuggestion(item);
            });
    
            this.dropdown.appendChild(li);
        });
    
        // ← Here, you set the first item highlighted by default:
        this.highlightedIndex = 0;  // <---- This sets the first item to be highlighted
        this.updateHighlight();     // <---- This applies the highlight styles to that item
        this.positionDropdown();
        this.dropdown.style.display = "block";

    }
    

    showNoData() {
        this.dropdown.innerHTML = "";
        const li = document.createElement("li");
        li.textContent = "No data";
        li.style.padding = "8px";
        li.style.color = "#999";
        this.dropdown.appendChild(li);
        this.dropdown.style.display = "block";
    }

    updateHighlight() {
        const items = this.dropdown.querySelectorAll("li");
        items.forEach((li, idx) => {
            if (idx === this.highlightedIndex) {
                li.style.backgroundColor = "#007bff";
                li.style.color = "white";
                li.scrollIntoView({ block: "nearest" });  // <-- Scroll highlighted into view
            } else {
                li.style.backgroundColor = "";
                li.style.color = "black";
            }
        });
    }
    
    onKeyDown(e) {
        if (this.suggestions.length === 0) return;

        if (e.key === "ArrowDown") {
            this.highlightedIndex = (this.highlightedIndex + 1) % this.suggestions.length;
            this.updateHighlight();
            e.preventDefault();
        } else if (e.key === "ArrowUp") {
            this.highlightedIndex = (this.highlightedIndex - 1 + this.suggestions.length) % this.suggestions.length;
            this.updateHighlight();
            e.preventDefault();
        } else if (e.key === "Enter" && this.highlightedIndex !== -1) {
            this.selectSuggestion(this.suggestions[this.highlightedIndex]);
            e.preventDefault();
        } else if (e.key === "Escape") {
            this.hideSuggestions();
        }
    }

    selectSuggestion(item) {
        this.selectedValue = item[this.valueField];
        this.input.value = this.getValue();
        this.selectedItem = item;

        if (typeof this.mapSelection === "function") {
            this.mapSelection(item);
        }

        this.hideSuggestions();
        this.input.dispatchEvent(new CustomEvent("itemSelected", { detail: item }));   
    }

    hideSuggestions() {
        this.dropdown.style.display = "none";
        this.suggestions = [];
        this.dropdown.innerHTML = "";
        this.highlightedIndex = -1;
        this.input.value = this.getValue();
        this.input.blur();
    }

    onClickOutside(e) {
        if (!this.element.contains(e.target)) {
            this.hideSuggestions();
        }
    }

    getValue() {
        return this.selectedValue !== null ? this.selectedValue : this.originalValue;
    }
    
}
