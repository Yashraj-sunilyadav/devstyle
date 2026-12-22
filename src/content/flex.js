function renderFlexCategory(element) {
    const styles = getComputedStyle(element);

    const isFlex = styles.display === "flex" || styles.display === "inline-flex";

    // Flex controls only appear for flex containers

    if (!isFlex) {
        return "";
    }

    return `

        <section
            class="devstyle-category"
            data-category="flex"
        >

            <button
                type="button"
                class="devstyle-category-header"
                data-category-toggle="flex"
            >

                <span class="devstyle-category-left">

                    <span class="devstyle-category-icon">
                        ↔
                    </span>

                    <span>
                        Flexbox
                    </span>

                </span>

                <span class="devstyle-arrow">
                    ⌄
                </span>

            </button>


            <div
                class="devstyle-category-content"
                data-category-content="flex"
            >

                <!-- DIRECTION -->

                <div class="devstyle-field">

                    <label>
                        Direction
                    </label>

                    <select
                        data-property="flexDirection"
                    >

                        <option
                            value="row"
                            ${styles.flexDirection === "row" ? "selected" : ""}
                        >
                            row
                        </option>

                        <option
                            value="row-reverse"
                            ${styles.flexDirection === "row-reverse" ? "selected" : ""}
                        >
                            row-reverse
                        </option>

                        <option
                            value="column"
                            ${styles.flexDirection === "column" ? "selected" : ""}
                        >
                            column
                        </option>

                        <option
                            value="column-reverse"
                            ${styles.flexDirection === "column-reverse" ? "selected" : ""}
                        >
                            column-reverse
                        </option>

                    </select>

                </div>


                <!-- WRAP -->

                <div class="devstyle-field">

                    <label>
                        Wrap
                    </label>

                    <select
                        data-property="flexWrap"
                    >

                        <option
                            value="nowrap"
                            ${styles.flexWrap === "nowrap" ? "selected" : ""}
                        >
                            nowrap
                        </option>

                        <option
                            value="wrap"
                            ${styles.flexWrap === "wrap" ? "selected" : ""}
                        >
                            wrap
                        </option>

                        <option
                            value="wrap-reverse"
                            ${styles.flexWrap === "wrap-reverse" ? "selected" : ""}
                        >
                            wrap-reverse
                        </option>

                    </select>

                </div>


                <!-- JUSTIFY CONTENT -->

                <div class="devstyle-field">

                    <label>
                        Justify Content
                    </label>

                    <select
                        data-property="justifyContent"
                    >

                        <option
                            value="flex-start"
                            ${styles.justifyContent === "flex-start" ? "selected" : ""}
                        >
                            flex-start
                        </option>

                        <option
                            value="center"
                            ${styles.justifyContent === "center" ? "selected" : ""}
                        >
                            center
                        </option>

                        <option
                            value="flex-end"
                            ${styles.justifyContent === "flex-end" ? "selected" : ""}
                        >
                            flex-end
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


                <!-- ALIGN ITEMS -->

                <div class="devstyle-field">

                    <label>
                        Align Items
                    </label>

                    <select
                        data-property="alignItems"
                    >

                        <option
                            value="stretch"
                            ${styles.alignItems === "stretch" ? "selected" : ""}
                        >
                            stretch
                        </option>

                        <option
                            value="flex-start"
                            ${styles.alignItems === "flex-start" ? "selected" : ""}
                        >
                            flex-start
                        </option>

                        <option
                            value="center"
                            ${styles.alignItems === "center" ? "selected" : ""}
                        >
                            center
                        </option>

                        <option
                            value="flex-end"
                            ${styles.alignItems === "flex-end" ? "selected" : ""}
                        >
                            flex-end
                        </option>

                        <option
                            value="baseline"
                            ${styles.alignItems === "baseline" ? "selected" : ""}
                        >
                            baseline
                        </option>

                    </select>

                </div>


                <!-- ALIGN CONTENT -->

                <div class="devstyle-field">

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
                            value="flex-start"
                            ${styles.alignContent === "flex-start" ? "selected" : ""}
                        >
                            flex-start
                        </option>

                        <option
                            value="center"
                            ${styles.alignContent === "center" ? "selected" : ""}
                        >
                            center
                        </option>

                        <option
                            value="flex-end"
                            ${styles.alignContent === "flex-end" ? "selected" : ""}
                        >
                            flex-end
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
                            value="stretch"
                            ${styles.alignContent === "stretch" ? "selected" : ""}
                        >
                            stretch
                        </option>

                    </select>

                </div>


                <!-- GAP -->

                <div class="devstyle-field">

                    <label>
                        Gap
                    </label>

                    <div class="devstyle-input-row">

                        <input
                            type="number"
                            data-property="gap"
                            min="0"
                            value="${parseFloat(styles.gap) || 0}"
                        >

                        <span class="devstyle-unit">
                            px
                        </span>

                    </div>

                </div>


                <!-- ROW GAP -->

                <div class="devstyle-field">

                    <label>
                        Row Gap
                    </label>

                    <div class="devstyle-input-row">

                        <input
                            type="number"
                            data-property="rowGap"
                            min="0"
                            value="${parseFloat(styles.rowGap) || 0}"
                        >

                        <span class="devstyle-unit">
                            px
                        </span>

                    </div>

                </div>


                <!-- COLUMN GAP -->

                <div class="devstyle-field">

                    <label>
                        Column Gap
                    </label>

                    <div class="devstyle-input-row">

                        <input
                            type="number"
                            data-property="columnGap"
                            min="0"
                            value="${parseFloat(styles.columnGap) || 0}"
                        >

                        <span class="devstyle-unit">
                            px
                        </span>

                    </div>

                </div>

            </div>

        </section>

    `;
}
