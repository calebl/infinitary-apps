package com.getinfinitary.app

import android.app.Application
import androidx.compose.ui.test.getBoundsInRoot
import androidx.compose.ui.test.hasTestTag
import com.getinfinitary.kit.StandInComputer
import com.getinfinitary.kit.list
import java.io.File
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import org.junit.After
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Lab only, never committed. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(application = Application::class, sdk = [35], qualifiers = "w412dp-h915dp-xxhdpi")
class BadgeLookTest : PhoneScreenFixture() {
    @After fun back() = RuntimeEnvironment.setFontScale(1f)

    private fun look(name: String, count: Int, dark: Boolean = true) {
        val chart = StandInComputer.home.list[0]
        val cards = (0 until count).map { i ->
            JsonObject(chart.jsonObject + mapOf("id" to JsonPrimitive("c-$i"), "title" to JsonPrimitive("Tide table ${i + 1}"),
                "lifecycleId" to JsonPrimitive("life-$i"), "offerId" to JsonPrimitive("offer-$i"), "currentUpdateId" to JsonPrimitive("update-$i")))
        }
        inReach(StandInComputer(), dark = dark, cards = JsonArray(cards))
        until { showing("card-pager") && showing("card-new") }
        compose.waitForIdle()
        val out = StringBuilder("$name pill=${showing("card-pager-pill")}")
        for (tag in listOf("card-pager-pill", "card-pager", "card-new", "message-box"))
            if (showing(tag)) out.append(" $tag=${compose.onNode(hasTestTag(tag), useUnmergedTree = true).getBoundsInRoot()}")
        File("build/outputs/roborazzi").mkdirs()
        File("build/outputs/roborazzi/looks.txt").appendText("$out\n")
        picture(name)
    }

    @Test fun en2() = look("en-2new", 3)
    @Test fun en12() = look("en-12new", 13)
    @Test fun en2light() = look("en-2new-light", 3, dark = false)
    @Test @Config(qualifiers = "vi-w412dp-h915dp-xxhdpi") fun vi2() = look("vi-2new", 3)
    @Test @Config(qualifiers = "vi-w412dp-h915dp-xxhdpi") fun vi12() = look("vi-12new", 13)
    @Test @Config(qualifiers = "ru-w412dp-h915dp-xxhdpi") fun ru12() = look("ru-12new", 13)
    @Test @Config(qualifiers = "ar-ldrtl-w412dp-h915dp-xxhdpi") fun ar2() = look("ar-2new", 3)
    @Test fun large13() { RuntimeEnvironment.setFontScale(1.3f); look("en-2new-1.3", 3) }
    @Test fun large20() { RuntimeEnvironment.setFontScale(2f); look("en-2new-2.0", 3) }
    @Test @Config(qualifiers = "w360dp-h780dp-xxhdpi") fun small() = look("en-2new-360", 3)
    @Test @Config(qualifiers = "w360dp-h780dp-xxhdpi") fun small12() = look("en-12new-360", 13)
    @Test @Config(qualifiers = "w320dp-h640dp-xhdpi") fun tiny() = look("en-2new-320", 3)
    @Test @Config(qualifiers = WIDE) fun wide() = look("en-2new-tablet", 3)
}
