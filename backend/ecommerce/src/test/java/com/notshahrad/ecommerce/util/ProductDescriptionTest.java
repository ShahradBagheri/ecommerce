package com.notshahrad.ecommerce.util;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ProductDescriptionTest {
    @Test
    void preservesLegacyTextRatherThanInterpretingMarkup() {
        String old = "Fish & chips\n<3";
        assertThat(ProductDescription.text(old, null)).isEqualTo(old);
        assertThat(ProductDescription.html(old, null)).isEqualTo("Fish &amp; chips<br>&lt;3");
    }

    @Test
    void keepsFormattingAndRejectsExecutableMarkupAndCss() {
        String html = "<h2 onclick='evil()'>Food</h2><p style='text-align:center;position:fixed'>"
                + "<b>Bold</b> <i>Italic</i> <u>Underlined</u> <font color='#ab1234'>Color</font></p>"
                + "<ol><li>One</li></ol><ul><li>Two</li></ul>"
                + "<script>alert(1)</script><img src=x onerror=alert(2)>"
                + "<span style='color:url(javascript:evil)'>Safe</span>";
        String result = ProductDescription.html(html, true);
        assertThat(result).contains("<h2>Food</h2>", "<b>Bold</b>", "<i>Italic</i>", "<u>Underlined</u>",
                "color:#ab1234", "text-align:center", "<ol>", "<ul>", "Safe")
                .doesNotContain("onclick", "position:", "script", "onerror", "url(", "<img");
        assertThat(ProductDescription.html(result, true)).isEqualTo(result);
        assertThat(ProductDescription.text(result, true)).contains("Food", "Color", "One", "Two", "Safe").doesNotContain("<");
    }
}
