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
                label: "Font Family",
                property: "fontFamily",
                type: "font",
            },

            {
                label: "Font Size",
                property: "fontSize",
                type: "number",
                unit: "px",
            },

            {
                label: "Font Weight",
                property: "fontWeight",
                type: "select",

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
                label: "Font Color",
                property: "color",
                type: "color",
            },

            {
                label: "Line Height",
                property: "lineHeight",
                type: "text",
            },

            {
                label: "Letter Spacing",
                property: "letterSpacing",
                type: "number",
                unit: "px",
            },

            {
                label: "Text Align",
                property: "textAlign",
                type: "select",

                options: ["left", "center", "right", "justify"],
            },
        ],
    },

    {
        id: "appearance",
        name: "Appearance",
        icon: "palette",

        properties: [
            {
                label: "Background Color",
                property: "backgroundColor",
                type: "color",
            },

            {
                label: "Opacity",
                property: "opacity",
                type: "number",
                unit: "",
            },
        ],
    },

    {
        id: "border",
        name: "Border",
        icon: "border",

        properties: [
            {
                label: "Border Width",
                property: "borderWidth",
                type: "number",
                unit: "px",
            },

            {
                label: "Border Radius",
                property: "borderRadius",
                type: "number",
                unit: "px",
            },

            {
                label: "Border Color",
                property: "borderColor",
                type: "color",
            },

            {
                label: "Border Style",
                property: "borderStyle",
                type: "select",

                options: ["none", "solid", "dashed", "dotted", "double"],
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
