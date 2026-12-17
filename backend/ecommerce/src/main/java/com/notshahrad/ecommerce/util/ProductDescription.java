package com.notshahrad.ecommerce.util;

import org.springframework.web.util.HtmlUtils;
import javax.swing.text.MutableAttributeSet;
import javax.swing.text.html.HTML;
import javax.swing.text.html.HTMLEditorKit;
import javax.swing.text.html.parser.ParserDelegator;
import java.io.StringReader;
import java.io.IOException;
import java.util.Set;
import java.util.Locale;

/** Emits only fixed formatting tags and narrowly validated color/alignment values.
 * No links, images, arbitrary CSS, attributes, or executable elements are ever emitted. */
public final class ProductDescription {
    private static final Set<String> TAGS = Set.of("p", "div", "span", "b", "strong", "i", "em", "u",
            "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "font", "br");
    private static final Set<String> BLOCKS = Set.of("p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "li", "br");

    private ProductDescription() {}

    public static String html(String value, Boolean formatted) {
        if (value == null) return null;
        return Boolean.TRUE.equals(formatted) ? parse(value, true)
                : HtmlUtils.htmlEscape(value).replace("\r\n", "\n").replace("\n", "<br>").replace("\r", "<br>");
    }

    public static String text(String value, Boolean formatted) {
        return value == null || !Boolean.TRUE.equals(formatted) ? value : parse(value, false).trim();
    }

    private static String parse(String value, boolean html) {
        StringBuilder out = new StringBuilder();
        try {
            new ParserDelegator().parse(new StringReader(value), new HTMLEditorKit.ParserCallback() {
                @Override public void handleText(char[] data, int pos) {
                    out.append(html ? HtmlUtils.htmlEscape(new String(data)) : new String(data));
                }
                @Override public void handleStartTag(HTML.Tag tag, MutableAttributeSet attrs, int pos) {
                    start(tag.toString(), attrs);
                }
                @Override public void handleSimpleTag(HTML.Tag tag, MutableAttributeSet attrs, int pos) {
                    if ("br".equals(tag.toString())) start("br", attrs);
                }
                @Override public void handleEndTag(HTML.Tag tag, int pos) {
                    String name = tag.toString();
                    if (html && TAGS.contains(name) && !"br".equals(name)) out.append("</").append(name).append(">");
                    if (!html && BLOCKS.contains(name)) out.append(" ");
                }
                private void start(String name, MutableAttributeSet attrs) {
                    if (!TAGS.contains(name)) return;
                    if (!html) { if (BLOCKS.contains(name)) out.append(" "); return; }
                    out.append("<").append(name);
                    String color = safeColor(attrs.getAttribute(HTML.Attribute.COLOR));
                    String align = safeAlign(attrs.getAttribute(HTML.Attribute.ALIGN));
                    Object style = attrs.getAttribute(HTML.Attribute.STYLE);
                    if (style != null) {
                        for (String part : style.toString().split(";")) {
                            String[] pair = part.split(":", 2);
                            if (pair.length != 2) continue;
                            if ("color".equalsIgnoreCase(pair[0].trim())) color = safeColor(pair[1]);
                            if ("text-align".equalsIgnoreCase(pair[0].trim())) align = safeAlign(pair[1]);
                        }
                    }
                    if (color != null || align != null) {
                        out.append(" style=\"");
                        if (color != null) out.append("color:").append(color).append(";");
                        if (align != null) out.append("text-align:").append(align).append(";");
                        out.append("\"");
                    }
                    out.append(">");
                }
            }, true);
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read product description", e);
        }
        return out.toString();
    }

    private static String safeColor(Object candidate) {
        if (candidate == null) return null;
        String value = candidate.toString().trim().toLowerCase(Locale.ROOT);
        return value.matches("#[0-9a-f]{3}([0-9a-f]{3})?|rgb\\(\\s*[0-9]{1,3}\\s*,\\s*[0-9]{1,3}\\s*,\\s*[0-9]{1,3}\\s*\\)|[a-z]{3,20}")
                ? value : null;
    }

    private static String safeAlign(Object candidate) {
        if (candidate == null) return null;
        String value = candidate.toString().trim().toLowerCase(Locale.ROOT);
        return Set.of("left", "right", "center", "justify", "start", "end").contains(value) ? value : null;
    }
}
