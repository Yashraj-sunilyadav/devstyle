const categories = [
    {
        id: "layout",
        name: "Layout",
        icon: "layout",

        properties: [
            {
                label: "Width",
                property: "width",
                type: "number",
                unit: "px",
            },

            {
                label: "Height",
                property: "height",
                type: "number",
                unit: "px",
            },

            {
                label: "Position",
                property: "position",
                type: "select",

                options: ["static", "relative", "absolute", "fixed", "sticky"],
            },

            {
                label: "Top",
                property: "top",
                type: "number",
                unit: "px",
            },

            {
                label: "Right",
                property: "right",
                type: "number",
                unit: "px",
            },

            {
                label: "Bottom",
                property: "bottom",
                type: "number",
                unit: "px",
            },

            {
                label: "Left",
                property: "left",
                type: "number",
                unit: "px",
            },

            {
                label: "Z Index",
                property: "zIndex",
                type: "number",
                unit: "",
            },
        ],
    },

    {
        id: "typography",
        name: "Typography",
        icon: "type",

        properties: [
            {
                label: "Font",
                keywords: "font family",
                property: "fontFamily",
                type: "font",
            },

            {
                label: "Size",
                keywords: "font size",
                property: "fontSize",
                type: "number",
                unit: "px",
            },

            {
                label: "Weight",
                keywords: "font weight bold",
                property: "fontWeight",
                type: "select",
                italicToggle: true,

                options: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],

                optionLabels: [
                    "100 - Thin",
                    "200 - Extra Light",
                    "300 - Light",
                    "400 - Normal",
                    "500 - Medium",
                    "600 - Semi Bold",
                    "700 - Bold",
                    "800 - Extra Bold",
                    "900 - Black",
                ],
            },

            {
                label: "Color",
                keywords: "font color text color",
                property: "color",
                type: "color",
            },

            {
                label: "Line Height",
                property: "lineHeight",
                type: "text",
            },

            {
                label: "Spacing",
                keywords: "letter spacing tracking",
                property: "letterSpacing",
                type: "number",
                unit: "px",
            },

            {
                label: "Decoration",
                keywords: "text decoration underline strikethrough",
                property: "textDecorationLine",
                type: "segmented",
                options: [
                    {
                        value: "underline",
                        text: "U",
                        title: "Underline",
                        style: "text-decoration: underline",
                    },
                    {
                        value: "line-through",
                        text: "S",
                        title: "Strikethrough",
                        style: "text-decoration: line-through",
                    },
                    {
                        value: "overline",
                        text: "O",
                        title: "Overline",
                        style: "text-decoration: overline",
                    },
                    { value: "none", text: "None", title: "No decoration" },
                ],
            },

            {
                label: "Case",
                keywords: "text transform uppercase",
                property: "textTransform",
                type: "segmented",
                options: [
                    { value: "capitalize", text: "Aa", title: "Capitalize" },
                    { value: "uppercase", text: "AA", title: "Uppercase" },
                    { value: "lowercase", text: "aa", title: "Lowercase" },
                    { value: "none", text: "None", title: "As written" },
                ],
            },

            {
                label: "Align",
                keywords: "text align alignment",
                property: "textAlign",
                type: "segmented",
                match: { start: "left", end: "right" },
                options: [
                    { value: "left", icon: "alignLeft", title: "Left" },
                    { value: "center", icon: "alignCenter", title: "Center" },
                    { value: "right", icon: "alignRight", title: "Right" },
                    { value: "justify", icon: "alignJustify", title: "Justify" },
                ],
            },
        ],
    },

    {
        id: "appearance",
        name: "Appearance",
        icon: "palette",

        properties: [
            {
                label: "Background",
                keywords: "background color",
                property: "backgroundColor",
                type: "color",
            },

            {
                label: "Opacity",
                property: "opacity",
                type: "range",
                min: 0,
                max: 1,
                step: 0.01,
            },

            {
                label: "Filter",
                keywords: "grayscale invert blur",
                property: "filter",
                type: "filter",
            },
        ],
    },

    {
        id: "border",
        name: "Border",
        icon: "border",

        properties: [
            {
                label: "Border",
                keywords: "border width style color radius sides",
                property: "border",
                type: "border",
            },
        ],
    },

    {
        id: "spacing",
        name: "Spacing",
        icon: "spacing",

        properties: [
            {
                label: "Margin",
                property: "margin",
                type: "text",
            },

            {
                label: "Padding",
                property: "padding",
                type: "text",
            },

            {
                label: "Gap",
                property: "gap",
                type: "number",
                unit: "px",
            },
        ],
    },
    {
        id: "effects",
        name: "Effects",
        icon: "effects",

        properties: [
            {
                label: "Box Shadow",
                property: "boxShadow",
                type: "shadow",
            },
        ],
    },
    {
        id: "box-model",
        name: "Box Model",
        icon: "box",

        properties: [
            {
                label: "Box Model",
                property: "boxModel",
                type: "boxModel",
            },
        ],
    },
];
