cmake_minimum_required(VERSION 3.22)
project(recstudio C CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
# 디버그 빌드에서도 소리가 끊기지 않게 항상 최적화한다
add_compile_options(-O3 -ffunction-sections -fdata-sections)

find_package(oboe REQUIRED CONFIG)

file(GLOB LAME_SRC vendor/lame/*.c)
add_library(lame STATIC ${LAME_SRC})
target_compile_definitions(lame PRIVATE HAVE_CONFIG_H)
target_include_directories(lame PRIVATE vendor/lame)
target_compile_options(lame PRIVATE -w)

file(GLOB RNN_SRC vendor/rnnoise/src/*.c)
add_library(rnnoise STATIC ${RNN_SRC})
target_include_directories(rnnoise PRIVATE vendor/rnnoise/include)
target_compile_options(rnnoise PRIVATE -w)

file(GLOB AW_SRC vendor/airwindows/aw*.cpp)
add_library(airwindows STATIC ${AW_SRC})
target_compile_options(airwindows PRIVATE -w)

add_library(recstudio SHARED jni.cpp core/offline.cpp core/verses.cpp core/fxlib.cpp core/fxmore.cpp)
target_include_directories(recstudio PRIVATE vendor/linear/include vendor/lame)
target_link_libraries(recstudio lame rnnoise airwindows oboe::oboe android log)
target_link_options(recstudio PRIVATE -Wl,--gc-sections -Wl,-z,max-page-size=16384)
