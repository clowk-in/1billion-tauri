buildscript {
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        classpath("com.android.tools.build:gradle:9.3.1")
        classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.10")
    }
}

allprojects {
    repositories {
        maven("https://clowk-in.github.io/1billion-kotlin") { content { includeGroup("in.clowk") } }
        google()
        mavenCentral()
    }
}

tasks.register("clean").configure {
    delete("build")
}

