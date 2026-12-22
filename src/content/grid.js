// =====================================================
// RENDER GRID CATEGORY
// Only appears for CSS Grid containers
// =====================================================

function renderGridCategory(element) {
    const styles = getComputedStyle(element);

    const isGrid = styles.display === "grid" || styles.display === "inline-grid";

    // Grid controls only appear for grid containers
    if (!isGrid) {
        return "";
    }

    return `

        <section
            class="devstyle-category"
            data-category="grid"
        >

            <button
                type="button"
                class="devstyle-category-header"
                data-category-toggle="grid"
            >

                <span class="devstyle-category-left">

                    <span class="devstyle-category-icon">
                        ▦
                    </span>

                    <span>
                        Grid
                    </span>

                </span>

                <span class="devstyle-arrow">
                    ⌄
                </span>

            </button>


            <div
                class="devstyle-category-content"
                data-category-content="grid"
            >


                <!-- =====================================
                     GRID TEMPLATE COLUMNS
                ====================================== -->

                <div
                    class="devstyle-field"
                    data-property-name="grid template columns"
                >

                    <label>
                        Template Columns
                    </label>

                    <input
                        type="text"
                        value="${escapeAttribute(styles.gridTemplateColumns)}"
                        data-property="gridTemplateColumns"
                    >

                </div>


                <!-- =====================================
                     GRID TEMPLATE ROWS
                ====================================== -->

                <div
                    class="devstyle-field"
                    data-property-name="grid template rows"
                >

                    <label>
                        Template Rows
                    </label>

                    <input
                        type="text"
                        value="${escapeAttribute(styles.gridTemplateRows)}"
                        data-property="gridTemplateRows"
                    >

                </div>


                <!-- =====================================
                     COLUMN GAP
                ====================================== -->

                <div
                    class="devstyle-field"
                    data-property-name="column gap"
                >

                    <label>
                        Column Gap
                    </label>

                    <div class="devstyle-input-row">

                        <input
                            type="number"
                            min="0"
                            value="${parseFloat(styles.columnGap) || 0}"
                            data-property="columnGap"
                        >

                        <span class="devstyle-unit">
                            px
                        </span>

                    </div>

                </div>


                <!-- =====================================
                     ROW GAP
                ====================================== -->

                <div
                    class="devstyle-field"
                    data-property-name="row gap"
                >

                    <label>
                        Row Gap
                    </label>

                    <div class="devstyle-input-row">

                        <input
                            type="number"
                            min="0"
                            value="${parseFloat(styles.rowGap) || 0}"
                            data-property="rowGap"
                        >

                        <span class="devstyle-unit">
                            px
                        </span>

                    </div>

                </div>


                <!-- =====================================
                     JUSTIFY ITEMS
                ====================================== -->

                <div
                    class="devstyle-field"
                    data-property-name="justify items"
                >

                    <label>
                        Justify Items
                    </label>

                    <select
                        data-property="justifyItems"
                    >

                        <option
                            value="normal"
                            ${styles.justifyItems === "normal" ? "selected" : ""}
                        >
                            normal
                        </option>

                        <option
                            value="stretch"
                            ${styles.justifyItems === "stretch" ? "selected" : ""}
                        >
                            stretch
                        </option>

                        <option
                            value="start"
                            ${styles.justifyItems === "start" ? "selected" : ""}
                        >
                            start
                        </option>

                        <option
                            value="center"
                            ${styles.justifyItems === "center" ? "selected" : ""}
                        >
                            center
                        </option>

                        <option
                            value="end"
                            ${styles.justifyItems === "end" ? "selected" : ""}
                        >
                            end
                        </option>

                    </select>

                </div>


                <!-- =====================================
                     ALIGN ITEMS
                ====================================== -->

                <div
                    class="devstyle-field"
                    data-property-name="align items"
                >

                    <label>
                        Align Items
                    </label>

                    <select
                        data-property="alignItems"
                    >

                        <option
                            value="normal"
                            ${styles.alignItems === "normal" ? "selected" : ""}
                        >
                            normal
                        </option>

                        <option
                            value="stretch"
                            ${styles.alignItems === "stretch" ? "selected" : ""}
                        >
                            stretch
                        </option>

                        <option
                            value="start"
                            ${styles.alignItems === "start" ? "selected" : ""}
                        >
                            start
                        </option>

                        <option
                            value="center"
                            ${styles.alignItems === "center" ? "selected" : ""}
                        >
                            center
                        </option>

                        <option
                            value="end"
                            ${styles.alignItems === "end" ? "selected" : ""}
                        >
                            end
                        </option>

                    </select>

                </div>


                <!-- =====================================
                     JUSTIFY CONTENT
                ====================================== -->

                <div
                    class="devstyle-field"
                    data-property-name="justify content"
                >

                    <label>
                        Justify Content
                    </label>

                    <select
                        data-property="justifyContent"
                    >

                        <option
                            value="normal"
                            ${styles.justifyContent === "normal" ? "selected" : ""}
                        >
                            normal
                        </option>

                        <option
                            value="start"
                            ${styles.justifyContent === "start" ? "selected" : ""}
                        >
                            start
                        </option>

                        <option
                            value="center"
                            ${styles.justifyContent === "center" ? "selected" : ""}
                        >
                            center
                        </option>

                        <option
                            value="end"
                            ${styles.justifyContent === "end" ? "selected" : ""}
                        >
                            end
                        </option>

                        <option
                            value="space-between"
                            ${styles.justifyContent === "space-between" ? "selected" : ""}
                        >
                            space-between
                        </option>

                        <option
                            value="space-around"
                            ${styles.justifyContent === "space-around" ? "selected" : ""}
                        >
                            space-around
                        </option>

                        <option
                            value="space-evenly"
                            ${styles.justifyContent === "space-evenly" ? "selected" : ""}
                        >
                            space-evenly
                        </option>

                    </select>

                </div>


                <!-- =====================================
                     ALIGN CONTENT
                ====================================== -->

                <div
                    class="devstyle-field"
                    data-property-name="align content"
                >

                    <label>
                        Align Content
                    </label>

                    <select
                        data-property="alignContent"
                    >

                        <option
                            value="normal"
                            ${styles.alignContent === "normal" ? "selected" : ""}
                        >
                            normal
                        </option>

                        <option
                            value="start"
                            ${styles.alignContent === "start" ? "selected" : ""}
                        >
                            start
                        </option>

                        <option
                            value="center"
                            ${styles.alignContent === "center" ? "selected" : ""}
                        >
                            center
                        </option>

                        <option
                            value="end"
                            ${styles.alignContent === "end" ? "selected" : ""}
                        >
                            end
                        </option>

                        <option
                            value="space-between"
                            ${styles.alignContent === "space-between" ? "selected" : ""}
                        >
                            space-between
                        </option>

                        <option
                            value="space-around"
                            ${styles.alignContent === "space-around" ? "selected" : ""}
                        >
                            space-around
                        </option>

                        <option
                            value="space-evenly"
                            ${styles.alignContent === "space-evenly" ? "selected" : ""}
                        >
                            space-evenly
                        </option>

                        <option
                            value="stretch"
                            ${styles.alignContent === "stretch" ? "selected" : ""}
                        >
                            stretch
                        </option>

                    </select>

                </div>


            </div>

        </section>

    `;
}
