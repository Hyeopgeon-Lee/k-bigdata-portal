/* Portal compatibility extension for TeaVM; Apache-2.0. */
package org.teavm.classlib.java.util;

public class TIllegalFormatWidthException extends TIllegalFormatException {
    private final int width;
    public TIllegalFormatWidthException(int width) {
        super(Integer.toString(width));
        this.width = width;
    }
    public int getWidth() {
        return width;
    }
}
